import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function Card({ label, value, tone }) {
  return (
    <div className={`card ${tone || ''}`}>
      <div className="card-value">{value}</div>
      <div className="card-label">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isInstitution = user.role === 'institution';
  const [summary, setSummary] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/api/dashboard'), api('/api/complaints')])
      .then(([s, c]) => {
        setSummary(s);
        setComplaints(c);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">Could not load data: {error}</p>;
  if (!summary) return <p>Loading...</p>;

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">Prototype • Synthetic data</p>

      {isInstitution && (
        <p><Link to="/submit">+ Submit a new complaint</Link></p>
      )}

      <div className="cards">
        <Card label="Total cases" value={summary.totalCases} />
        <Card label="Open cases" value={summary.openCases} />
        {!isInstitution && (
          <Card label="Related-case groups" value={summary.relatedCaseGroups} tone="warn" />
        )}
        <Card label="Overdue cases" value={summary.overdueCases} tone="danger" />
      </div>

      <h2>Recent complaints</h2>
      <table>
        <thead>
          <tr>
            <th>Case ID</th>
            <th>Institution</th>
            <th>Bureau</th>
            <th>Status</th>
            <th>Overdue</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((c) => (
            <tr key={c.caseId}>
              <td><Link to={`/cases/${c.caseId}`}>{c.caseId}</Link></td>
              <td>
                {isInstitution ? (
                  c.institutionName
                ) : (
                  <Link to={`/institutions/${c.institutionId}`}>{c.institutionId}</Link>
                )}
              </td>
              <td>{c.bureau}</td>
              <td>{c.status}</td>
              <td>{c.isOverdue ? 'Yes' : '-'}</td>
            </tr>
          ))}
          {complaints.length === 0 && (
            <tr><td colSpan="5">No complaints yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}