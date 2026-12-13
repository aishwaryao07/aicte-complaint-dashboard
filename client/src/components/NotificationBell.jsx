import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const key = `seen-${user.id}`;
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => localStorage.getItem(key) || '1970-01-01');

  useEffect(() => {
    const load = () => api('/api/notifications').then(setItems).catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const unread = items.filter((n) => new Date(n.createdAt) > new Date(seenAt)).length;

  const toggle = () => {
    if (open) {
      const now = new Date().toISOString();
      localStorage.setItem(key, now);
      setSeenAt(now);
    }
    setOpen(!open);
  };

  const label = (n) => {
    const what = n.action.replaceAll('_', ' ').toLowerCase();
    return n.from ? `${what}: ${n.from} → ${n.to}` : `${what}: ${n.to}`;
  };

  return (
    <div className="bell">
      <button className="link-button" onClick={toggle}>
        Notifications{unread > 0 && <span className="count">{unread}</span>}
      </button>
      {open && (
        <div className="bell-panel">
          {items.length === 0 && <p className="muted">No updates yet.</p>}
          {items.map((n) => (
            <div key={n.id} className="bell-item">
              <Link to={`/cases/${n.caseId}`} onClick={toggle}>{n.caseId}</Link> {label(n)}
              <div className="muted">
                {n.actor} • {new Date(n.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}