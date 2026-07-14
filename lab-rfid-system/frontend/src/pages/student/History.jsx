import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

export default function History() {
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.myTransactions().then(setTransactions).catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Borrowing history</h1>
        <p>Every equipment transaction tied to your student RFID</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Equipment</th>
              <th>Issue date</th>
              <th>Due date</th>
              <th>Return date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.transaction_id}>
                <td>{t.equipment_name}</td>
                <td>{new Date(t.issue_date).toLocaleDateString()}</td>
                <td>{new Date(t.due_date).toLocaleDateString()}</td>
                <td>{t.return_date ? new Date(t.return_date).toLocaleDateString() : '—'}</td>
                <td><StatusBadge status={t.status} /></td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--text-muted)' }}>No history yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
