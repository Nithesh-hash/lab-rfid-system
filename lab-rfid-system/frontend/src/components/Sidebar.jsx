import { NavLink, useNavigate } from 'react-router-dom';
import { clearSession } from '../api/client';

const studentLinks = [
  { to: '/student', label: 'Dashboard', end: true },
  { to: '/student/equipment', label: 'Equipment' },
  { to: '/student/borrowed', label: 'My Borrowed Items' },
  { to: '/student/history', label: 'History' }
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/equipment', label: 'Equipment' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/transactions', label: 'Transactions' },
  { to: '/admin/rfid', label: 'RFID Registration' }
];

export default function Sidebar({ role, userName }) {
  const navigate = useNavigate();
  const links = role === 'admin' ? adminLinks : studentLinks;

  const handleLogout = () => {
    clearSession();
    navigate('/login');
  };

  return (
    <aside
      style={{
        width: 220,
        borderRight: '1px solid var(--border-soft)',
        background: 'var(--bg-surface)',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px 24px' }}>
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--accent)',
            boxShadow: '0 0 8px var(--accent)'
          }}
        />
        <h3 style={{ fontSize: 16 }}>LabTrack</h3>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            style={({ isActive }) => ({
              padding: '9px 12px',
              borderRadius: 6,
              color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              background: isActive ? 'var(--accent-dim)' : 'transparent',
              fontSize: 13,
              fontWeight: 500
            })}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ marginTop: 'auto', paddingTop: 20, borderTop: '1px solid var(--border-soft)' }}>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '0 8px', marginBottom: 10 }}>
          Signed in as <br />
          <span style={{ color: 'var(--text-primary)' }}>{userName}</span>
        </div>
        <button className="btn-secondary btn" style={{ width: '100%' }} onClick={handleLogout}>
          Log out
        </button>
      </div>
    </aside>
  );
}
