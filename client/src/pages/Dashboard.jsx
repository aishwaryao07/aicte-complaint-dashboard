import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#64748b'];

const toData = (obj = {}) => Object.entries(obj).map(([name, value]) => ({ name, value }));

// Shortens long labels so they cannot run into each other
const short = (v) => (v.length > 14 ? v.slice(0, 13) + '…' : v);

function Card({ label, value, tone }) {
  return (
    <div className={`card ${tone || ''}`}>
      <div className="card-value">{value}</div>
      <div className="card-label">{label}</div>
    </div>
  );
}

function ChartBox({ title, children }) {
  return (
    <div className="chart-box">
      <h3>{title}</h3>
      {children}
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

  const byBureau = toData(summary.byBureau);
  const byStatus = toData(summary.byStatus);
  const byCategory = toData(summary.byCategory);

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">Prototype • Synthetic data</p>

      {isInstitution && <p><Link to="/submit">+ Submit a new complaint</Link></p>}

      <div className="cards">
        <Card label="Total cases" value={summary.totalCases} />
        <Card label="Open cases" value={summary.openCases} />
        {!isInstitution && (
          <Card label="Related-case groups" value={summary.relatedCaseGroups} tone="warn" />
        )}
        <Card label="Overdue cases" value={summary.overdueCases} tone="danger" />
      </div>

      {summary.totalCases > 0 && (
        <div className="charts">
          <ChartBox title="Cases by Bureau">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={byBureau} dataKey="value" nameKey="name" outerRadius={70} label>
                  {byBureau.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartBox>

          <ChartBox title="Cases by status">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byStatus} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={70}
                  tickFormatter={short}
                />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>

          <ChartBox title="Cases by category">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byCategory} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={70}
                  tickFormatter={short}
                />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </div>
      )}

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