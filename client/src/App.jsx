import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Complaints from './pages/Complaints';
import Institutions from './pages/Institutions';
import Institution from './pages/Institution';
import Case from './pages/Case';
import SubmitComplaint from './pages/SubmitComplaint';
import MyComplaints from './pages/MyComplaints';
import NotificationBell from './components/NotificationBell';

// Shows the page only to logged-in users with an allowed role
function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

const ROLE_LABEL = { admin: 'Admin', officer: 'Officer', institution: 'Institution' };
const STAFF = ['admin', 'officer'];

function Nav() {
  const { user, logout } = useAuth();
  const staff = user && STAFF.includes(user.role);
  const institution = user && user.role === 'institution';

  return (
    <nav className="nav">
      <strong>Institution Complaint Monitor</strong>
      {user && <NavLink to="/" end>Dashboard</NavLink>}
      {staff && <NavLink to="/complaints">Complaints</NavLink>}
      {staff && <NavLink to="/institutions">Institutions</NavLink>}
      {institution && <NavLink to="/my-complaints">My complaints</NavLink>}
      {institution && <NavLink to="/submit">Submit complaint</NavLink>}
      <span className="spacer" />
      {user ? (
        <>
                   <NotificationBell />
          <span className="who">
            {user.name} • {ROLE_LABEL[user.role]}
            {user.bureau ? ` (${user.bureau})` : ''}
            {user.institutionId ? ` (${user.institutionId})` : ''}
          </span>
          <button className="link-button" onClick={logout}>Log out</button>
        </>
      ) : (
        <>
          <NavLink to="/login">Log in</NavLink>
          <NavLink to="/register">Register</NavLink>
        </>
      )}
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Nav />
        <div className="page">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<Protected><Dashboard /></Protected>} />
            <Route path="/complaints" element={<Protected roles={STAFF}><Complaints /></Protected>} />
            <Route path="/institutions" element={<Protected roles={STAFF}><Institutions /></Protected>} />
            <Route path="/institutions/:id" element={<Protected roles={STAFF}><Institution /></Protected>} />
            <Route path="/my-complaints" element={<Protected roles={['institution']}><MyComplaints /></Protected>} />
            <Route path="/submit" element={<Protected roles={['institution']}><SubmitComplaint /></Protected>} />
            <Route path="/cases/:caseId" element={<Protected><Case /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}