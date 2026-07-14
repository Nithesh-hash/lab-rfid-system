import { useEffect, useState } from 'react';
import { api } from '../../api/client';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [syncResult, setSyncResult] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const load = () => api.dashboardStats().then(setStats).catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const runSyncCheck = async () => {
    setChecking(true);
    try {
      const result = await api.syncCheck();
      setSyncResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Admin dashboard</h1>
        <p>Real-time overview of lab inventory and activity</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {stats && (
        <>
          <div className="card-grid">
            <div className="stat-card">
              <div className="value">{stats.equipment.AVAILABLE || 0}</div>
              <div className="label">Available equipment</div>
            </div>
            <div className="stat-card warn">
              <div className="value">{stats.transactions.ISSUED || 0}</div>
              <div className="label">Currently issued</div>
            </div>
            <div className="stat-card danger">
              <div className="value">{stats.transactions.OVERDUE || 0}</div>
              <div className="label">Overdue</div>
            </div>
            <div className="stat-card">
              <div className="value">{stats.students_currently_in_lab}</div>
              <div className="label">Students in lab now</div>
            </div>
          </div>
        </>
      )}

      <div className="card" style={{ maxWidth: 640 }}>
        <h3 style={{ fontSize: 15, marginBottom: 6 }}>Inventory sync check</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 14 }}>
          Runs the self-synchronizing consistency checks (Novelty 3) against the live database —
          flags any equipment whose recorded state disagrees with its transaction history.
        </p>
        <button className="btn" onClick={runSyncCheck} disabled={checking}>
          {checking ? 'Checking…' : 'Run sync check'}
        </button>

        {syncResult && (
          <div style={{ marginTop: 16 }}>
            {syncResult.issue_count === 0 ? (
              <div className="success-banner">No inconsistencies detected. Inventory is in sync.</div>
            ) : (
              <div className="error-banner">
                {syncResult.issue_count} inconsistenc{syncResult.issue_count === 1 ? 'y' : 'ies'} found:
                <ul style={{ margin: '8px 0 0 18px' }}>
                  {syncResult.issues.map((issue, i) => (
                    <li key={i}>{issue.detail}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
