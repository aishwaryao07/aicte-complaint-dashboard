import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const BUREAUS = ['RB', 'PGRC', 'OTHER'];
const STATUSES = ['New', 'Under review', 'Pending action', 'Awaiting other Bureau', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const CATEGORIES = [
  'Regulatory compliance',
  'Approval-related issue',
  'Student grievance',
  'Fee-related grievance',
  'Other',
];

const EMPTY = { search: '', bureau: '', status: '', priority: '', category: '' };

export default function Complaints() {
  const [filters, setFilters] = useState(EMPTY);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    api(`/api/complaints?${params.toString()}`)
      .then((data) => {
        setComplaints(data);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [filters]);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  const select = (key, label, options) => (
    <select value={filters[key]} onChange={set(key)}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );

  const shown = unassignedOnly
    ? complaints.filter((c) => c.assignedTo === 'Unassigned')
    : complaints;

  const downloadReport = () => {
    const quote = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const header = ['Case ID', 'Institution', 'Category', 'Bureau', 'Assigned to', 'Status', 'Priority', 'Due date', 'Overdue'];
    const rows = shown.map((c) => [
      c.caseId,
      c.institutionName,
      c.category,
      c.bureau,
      c.assignedTo,
      c.status,
      c.priority,
      c.dueDate ? new Date(c.dueDate).toLocaleDateString() : '',
      c.isOverdue ? 'Yes' : 'No',
    ]);
    const csv = [header, ...rows].map((r) => r.map(quote).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `complaints-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clear = () => {
    setFilters(EMPTY);
    setUnassignedOnly(false);
  };

  return (
    <div>
      <h1>Complaint register</h1>

      <div className="reg-filters">
        <div className="reg-filter-row">
          <input
            placeholder="Search institution name or case ID"
            value={filters.search}
            onChange={set('search')}
          />
          {select('bureau', 'All Bureaus', BUREAUS)}
          {select('status', 'All statuses', STATUSES)}
          {select('priority', 'All priorities', PRIORITIES)}
          {select('category', 'All categories', CATEGORIES)}

          <label className="reg-check">
            <input
              type="checkbox"
              checked={unassignedOnly}
              onChange={(e) => setUnassignedOnly(e.target.checked)}
            />
            <span>Unassigned only</span>
          </label>
          <button type="button" onClick={clear}>Clear</button>
        </div>
      </div>

      <p className="muted">{shown.length} case(s) shown</p>

      {error && <p className="error">Could not load data: {error}</p>}

      <table>
        <thead>
          <tr>
            <th>Case ID</th>
            <th>Institution</th>
            <th>Category</th>
            <th>Bureau</th>
            <th>Assigned to</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Overdue</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c.caseId}>
              <td><Link to={`/cases/${c.caseId}`}>{c.caseId}</Link></td>
              <td>
                <Link to={`/institutions/${c.institutionId}`}>{c.institutionName}</Link>
              </td>
              <td>{c.category}</td>
              <td>{c.bureau}</td>
              <td>{c.assignedTo}</td>
              <td>{c.status}</td>
              <td>{c.priority}</td>
              <td>{c.isOverdue ? 'Yes' : '-'}</td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr>
              <td colSpan="8">No cases match these filters.</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="reg-footer">
        <button type="button" onClick={downloadReport} disabled={shown.length === 0}>
          Download CSV
        </button>
      </div>
    </div>
  );
}