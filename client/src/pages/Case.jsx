import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, downloadFile } from '../api';
import { useAuth } from '../AuthContext';

const STATUSES = ['New', 'Under review', 'Pending action', 'Awaiting other Bureau', 'Resolved', 'Closed'];
const BUREAUS = ['RB', 'PGRC', 'OTHER'];

export default function Case() {
  const { caseId } = useParams();
  const { user } = useAuth();
  const staff = user.role === 'admin' || user.role === 'officer';

  const [complaint, setComplaint] = useState(null);
  const [related, setRelated] = useState([]);
  const [audit, setAudit] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ status: '', bureau: '', assignedTo: '', reason: '' });

  const load = useCallback(() => {
    const requests = [api(`/api/complaints/${caseId}`)];
    if (staff) {
      requests.push(
        api(`/api/complaints/${caseId}/related`),
        api(`/api/complaints/${caseId}/audit`),
        api('/api/users/officers')
      );
    }
    return Promise.all(requests)
      .then(([c, r, a, o]) => {
        setComplaint(c);
        setRelated(r || []);
        setAudit(a || []);
        setOfficers(o || []);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [caseId, staff]);

  useEffect(() => {
    setComplaint(null);
    setMessage('');
    load();
  }, [load]);

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submitUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    const body = { reason: form.reason };
    if (form.status) body.status = form.status;
    if (form.bureau) body.bureau = form.bureau;
    if (form.assignedTo) body.assignedTo = form.assignedTo;
    // Handing a case to another Bureau without naming a new officer: reset it to Unassigned
    if (form.bureau && form.bureau !== complaint.bureau && !form.assignedTo) {
      body.assignedTo = 'Unassigned';
    }
    try {
      await api(`/api/complaints/${caseId}/status`, { method: 'PATCH', body: JSON.stringify(body) });
      setForm({ status: '', bureau: '', assignedTo: '', reason: '' });
      setMessage('Update recorded.');
      await load();
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    }
  };

  // One-click claim for an officer of the same Bureau
  const assignToMe = async () => {
    setMessage('');
    try {
      await api(`/api/complaints/${caseId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo: user.name, reason: `Claimed by ${user.name}` }),
      });
      setMessage('Case assigned to you.');
      await load();
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    }
  };

  const decide = async (relatedCaseId, decision) => {
    const reason = window.prompt(`Reason for marking ${relatedCaseId} as ${decision}:`);
    if (!reason || !reason.trim()) return; // cancelled or empty
    try {
      await api(`/api/complaints/${caseId}/links`, {
        method: 'POST',
        body: JSON.stringify({ relatedCaseId, decision, reason }),
      });
      setMessage(`Link ${decision.toLowerCase()}.`);
      await load();
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    }
  };

  const download = async (file) => {
    try {
      await downloadFile(`/api/complaints/${caseId}/files/${file.filename}`, file.originalName);
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    }
  };

  if (error) return <p className="error">Could not load data: {error}</p>;
  if (!complaint) return <p>Loading...</p>;

  // Officers of the Bureau the case will belong to after this update
  const targetBureau = form.bureau || complaint.bureau;
  const assignable = officers.filter((o) => o.bureau === targetBureau);
  const canClaim =
    user.role === 'officer' && user.bureau === complaint.bureau && complaint.assignedTo !== user.name;

  return (
    <div>
      <p>
        {staff ? (
          <Link to={`/institutions/${complaint.institutionId}`}>← {complaint.institutionId}</Link>
        ) : (
          <Link to="/my-complaints">← My complaints</Link>
        )}
      </p>
      <h1>{complaint.caseId}</h1>
      <p className="muted">
        {complaint.institutionName} • {complaint.category} • Synthetic data
      </p>

      <div className="detail">
        <div><strong>Bureau:</strong> {complaint.bureau}</div>
        <div>
          <strong>Assigned to:</strong> {complaint.assignedTo}
          {staff && canClaim && (
            <button className="small-button" onClick={assignToMe}>Assign to me</button>
          )}
        </div>
        <div><strong>Status:</strong> {complaint.status}</div>
        <div><strong>Priority:</strong> {complaint.priority}</div>
        <div>
          <strong>Due:</strong> {complaint.dueDate ? new Date(complaint.dueDate).toLocaleDateString() : '-'}
          {complaint.isOverdue && <span className="badge danger">Overdue</span>}
        </div>
        <div><strong>Submitted by:</strong> {complaint.submittedBy || '-'}</div>
        <div><strong>Last updated:</strong> {new Date(complaint.updatedAt).toLocaleString()}</div>
        <div className="full"><strong>Description:</strong> {complaint.description}</div>
      </div>

      {message && <p className="message">{message}</p>}

      <h2>Attachments</h2>
      {complaint.attachments && complaint.attachments.length > 0 ? (
        <ul className="file-list">
          {complaint.attachments.map((f) => (
            <li key={f.filename}>
              <button className="file-link" onClick={() => download(f)}>{f.originalName}</button>
              <span className="muted"> ({Math.round(f.size / 1024)} KB)</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No documents attached.</p>
      )}

      {staff && (
        <>
          <h2>Suggested related cases</h2>
          <p className="muted">Suggestions only. An officer decides whether cases are really related.</p>
          <table>
            <thead>
              <tr>
                <th>Case</th>
                <th>Bureau</th>
                <th>Confidence</th>
                <th>Why it was suggested</th>
                <th>Review</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {related.map((r) => (
                <tr key={r.caseId}>
                  <td><Link to={`/cases/${r.caseId}`}>{r.caseId}</Link></td>
                  <td>{r.bureau}</td>
                  <td><span className={`badge ${r.confidence.toLowerCase()}`}>{r.confidence}</span></td>
                  <td>
                    <ul className="reasons">
                      {r.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  </td>
                  <td>{r.reviewStatus}</td>
                  <td className="actions">
                    <button onClick={() => decide(r.caseId, 'Confirmed')}>Confirm</button>
                    <button onClick={() => decide(r.caseId, 'Rejected')}>Reject</button>
                  </td>
                </tr>
              ))}
              {related.length === 0 && (
                <tr><td colSpan="6">No other cases at this institution.</td></tr>
              )}
            </tbody>
          </table>

          <h2>Update status, assign or hand off</h2>
          <form className="update-form" onSubmit={submitUpdate}>
            <select value={form.status} onChange={setField('status')}>
              <option value="">Status (no change)</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={form.bureau} onChange={setField('bureau')}>
              <option value="">Bureau (no change)</option>
              {BUREAUS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select value={form.assignedTo} onChange={setField('assignedTo')}>
              <option value="">Assign to (no change)</option>
              {assignable.map((o) => <option key={o._id} value={o.name}>{o.name}</option>)}
              <option value="Unassigned">Unassigned</option>
            </select>
            <input
              className="wide"
              placeholder="Reason (required)"
              value={form.reason}
              onChange={setField('reason')}
            />
            <button type="submit">Save update</button>
          </form>
          <p className="muted">
            Officers can change only their own Bureau's cases. Changing the Bureau without choosing an
            officer resets the case to Unassigned.
          </p>

          <h2>Timeline</h2>
          <ul className="timeline">
            {audit.map((a) => (
              <li key={a._id}>
                <div className="when">{new Date(a.createdAt).toLocaleString()}</div>
                <div className="what">
                  {a.action.replaceAll('_', ' ')}
                  {(a.from || a.to) && (
                    <span className="change">{a.from ? `${a.from} → ${a.to}` : a.to}</span>
                  )}
                </div>
                <div className="meta">Reason: {a.reason} • By: {a.actor}</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}