import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

export default function EquipmentAvailability() {
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = async (q = '') => {
    try {
      const data = await api.listEquipment(q ? `?search=${encodeURIComponent(q)}` : '');
      setEquipment(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Equipment availability</h1>
        <p>Live inventory — updates automatically as items are issued and returned</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="field" style={{ maxWidth: 320 }}>
        <input
          type="text"
          placeholder="Search equipment…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            load(e.target.value);
          }}
        />
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Tag</th>
              <th>Available</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {equipment.map((e) => (
              <tr key={e.equipment_id}>
                <td>{e.name}</td>
                <td>{e.category}</td>
                <td><span className="tag-id">{e.rfid_tag_id || '—'}</span></td>
                <td>{e.available_quantity} / {e.total_quantity}</td>
                <td><StatusBadge status={e.status} /></td>
              </tr>
            ))}
            {equipment.length === 0 && (
              <tr>
                <td colSpan={5} style={{ color: 'var(--text-muted)' }}>No equipment found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
