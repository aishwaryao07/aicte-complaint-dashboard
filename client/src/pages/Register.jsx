import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    institutionName: '',
    institutionId: '',
    contactName: '',
    email: '',
    password: '',
    city: '',
    state: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>Register your institution</h1>
      <p className="muted">Use synthetic details only in this prototype.</p>

      <form onSubmit={submit} className="stack">
        <label>
          Institution name
          <input value={form.institutionName} onChange={set('institutionName')} required />
        </label>
        <label>
          AICTE institution ID
          <input placeholder="e.g. INST-900" value={form.institutionId} onChange={set('institutionId')} required />
        </label>
        <label>
          City
          <input value={form.city} onChange={set('city')} />
        </label>
        <label>
          State
          <input value={form.state} onChange={set('state')} />
        </label>
        <label>
          Contact person
          <input value={form.contactName} onChange={set('contactName')} required />
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>
          Password (at least 8 characters)
          <input type="password" minLength={8} value={form.password} onChange={set('password')} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p>
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}