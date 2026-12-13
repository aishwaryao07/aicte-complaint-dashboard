import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Demo shortcuts: emails only, never passwords. Shown in development only.
const DEMO = [
  { label: 'Admin', email: 'admin@aicte.demo' },
  { label: 'RB officer 1', email: 'rb1@aicte.demo' },
  { label: 'RB officer 2', email: 'rb2@aicte.demo' },
  { label: 'RB officer 3', email: 'rb3@aicte.demo' },
  { label: 'PGRC officer 1', email: 'pgrc1@aicte.demo' },
  { label: 'PGRC officer 2', email: 'pgrc2@aicte.demo' },
  { label: 'Institution', email: 'inst204@demo.edu' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>Log in</h1>
      <p className="muted">Institution Complaint Monitor • Prototype with synthetic data</p>

      <form onSubmit={submit} className="stack">
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p>
        New institution? <Link to="/register">Register here</Link>
      </p>

      {import.meta.env.DEV && (
        <div className="demo-box">
          <h3 className="demo-title">Demo accounts</h3>
          <p className="demo-help">Click one to fill in the email, then type the password.</p>
          <div className="demo-buttons">
            {DEMO.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword('');
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}