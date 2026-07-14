import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

export default function TransactionMonitoring() {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const load = (status) => {
    const query = status ? `?status=${status}` : '';
    api.allTransactions(query).then(setTransactions).catch((err) => setError(err.message));
  };

  useEffect(() => {
    load('');
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Transaction monitoring</h1>
        <p>Every issue/return transaction across the lab</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="field" style={{ maxWidth: 220 }}>
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            load(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="ISSUED">Issued</option>
          <option value="OVERDUE">Overdue</option>
          <option value="RETURNED">Returned</option>
        </select>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Student</th>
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
                <td>{t.student_name}</td>
                <td>{t.equipment_name}</td>
                <td>{new Date(t.issue_date).toLocaleDateString()}</td>
                <td>{new Date(t.due_date).toLocaleDateString()}</td>
                <td>{t.return_date ? new Date(t.return_date).toLocaleDateString() : '—'}</td>
                <td><StatusBadge status={t.status} /></td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: 'var(--text-muted)' }}>No transactions found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
