import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

// Only these two kinds of updates are shown, each as a short message
const message = (n) => {
  if (n.action === 'STATUS_CHANGE') return `Status changed to ${n.to}`;
  if (n.action === 'LINK_CONFIRMED') return `Link confirmed with ${n.to}`;
  if (n.action === 'HANDOFF') return `Case reassigned to ${(n.to || '').split(' / ')[1] || n.to}`;
  return null;
};

const when = (d) =>
  new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function NotificationBell() {
  const { user } = useAuth();
  const key = `seen-${user.id}`;
  const ref = useRef(null);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => localStorage.getItem(key) || '1970-01-01');

  useEffect(() => {
    const load = () => api('/api/notifications').then(setItems).catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  // Keep only status and confirmation updates
  const shown = items.filter((n) => message(n));

  const unread = shown.filter((n) => new Date(n.createdAt) > new Date(seenAt)).length;

  // Closing the panel marks everything as seen
  const close = () => {
    const now = new Date().toISOString();
    localStorage.setItem(key, now);
    setSeenAt(now);
    setOpen(false);
  };

  const toggle = () => (open ? close() : setOpen(true));

  // Click outside or press Esc to close
  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) close();
    };
    const onEscape = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  return (
    <div className="bell" ref={ref}>
      <button className="link-button" onClick={toggle} aria-label="Notifications">
        <Bell size={22} color="#ffffff" />
        {unread > 0 && <span className="count">{unread}</span>}
      </button>

      {open && (
        <div className="bell-panel">
          {shown.length === 0 && <p className="bell-empty">No updates yet.</p>}
          {shown.map((n) => (
            <div key={n.id} className="bell-item">
              <div className="bell-item-main">
                <Link to={`/cases/${n.caseId}`} onClick={close}>{n.caseId}</Link>
                <span>{message(n)}</span>
              </div>
              <div className="bell-item-meta">{when(n.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}