import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const CATEGORIES = [
  'Regulatory compliance',
  'Approval-related issue',
  'Student grievance',
  'Fee-related grievance',
  'Other',
];
const PRIORITIES = ['Low', 'Medium', 'High'];
const MAX_SIZE = 5 * 1024 * 1024;

export default function SubmitComplaint() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ category: '', priority: 'Medium', description: '' });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const pickFiles = (e) => {
    const chosen = Array.from(e.target.files);
    if (chosen.length > 5) return setError('You can attach at most 5 files');
    if (chosen.some((f) => f.size > MAX_SIZE)) return setError('Each file must be 5 MB or less');
    setError('');
    setFiles(chosen);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.description.trim().length < 20) {
      return setError('Please describe the complaint in at least 20 characters');
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append('category', form.category);
      body.append('priority', form.priority);
      body.append('description', form.description);
      files.forEach((f) => body.append('files', f));
      const created = await api('/api/complaints', { method: 'POST', body });
      navigate(`/cases/${created.caseId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card wide-card">
      <h1>Submit a complaint</h1>
      <p className="muted">
        Submitting as institution {user.institutionId}. The complaint is sent to the right Bureau
        automatically. Use synthetic details only.
      </p>

      <form onSubmit={submit} className="stack">
        <label>
          Category
          <select value={form.category} onChange={set('category')} required>
            <option value="">Choose a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Description
          <textarea
            rows="6"
            placeholder="Describe your complaint (at least 20 characters)..."
            value={form.description}
            onChange={set('description')}
            required
          />
        </label>
        <label>
          Supporting documents (PDF, PNG or JPG, up to 5 files, 5 MB each)
          <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg" onChange={pickFiles} />
        </label>
        {files.length > 0 && (
          <ul className="file-list">
            {files.map((f) => (
              <li key={f.name}>{f.name} ({Math.round(f.size / 1024)} KB)</li>
            ))}
          </ul>
        )}
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Submitting...' : 'Submit complaint'}
        </button>
      </form>
    </div>
  );
}