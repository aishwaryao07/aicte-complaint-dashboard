import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function MyComplaints() {
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/complaints')
      .then(setComplaints)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">Could not load data: {error}</p>;
  if (!complaints) return <p>Loading...</p>;

  return (
    <div>
      <h1>My complaints</h1>
      <p><Link to="/submit">+ Submit a new complaint</Link></p>

      <table>
        <thead>
          <tr>
            <th>Case ID</th>
            <th>Category</th>
            <th>Bureau</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Due</th>
            <th>Overdue</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((c) => (
            <tr key={c.caseId}>
              <td><Link to={`/cases/${c.caseId}`}>{c.caseId}</Link></td>
              <td>{c.category}</td>
              <td>{c.bureau}</td>
              <td>{c.status}</td>
              <td>{c.priority}</td>
              <td>{c.dueDate ? new Date(c.dueDate).toLocaleDateString() : '-'}</td>
              <td>{c.isOverdue ? 'Yes' : '-'}</td>
            </tr>
          ))}
          {complaints.length === 0 && (
            <tr><td colSpan="7">You haven't submitted any complaints yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}