import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import StatusBadge from '../../components/StatusBadge';

const emptyForm = { name: '', category: '', description: '', total_quantity: 1, rfid_tag_id: '' };

export default function EquipmentManagement() {
  const [equipment, setEquipment] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = () => api.listEquipment().then(setEquipment).catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.createEquipment({ ...form, total_quantity: Number(form.total_quantity) });
      setForm(emptyForm);
      setSuccess('Equipment added.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleMaintenance = async (id) => {
    setError('');
    try {
      await api.setMaintenance(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Equipment management</h1>
        <p>Add equipment and assign RFID tags for lab inventory</p>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="card" style={{ maxWidth: 520, marginBottom: 24 }}>
        <h3 style={{ fontSize: 15, marginBottom: 14 }}>Add new equipment</h3>
        <form onSubmit={handleAdd}>
          <div className="field">
            <label>Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Category</label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Total quantity</label>
            <input
              type="number"
              min="1"
              value={form.total_quantity}
              onChange={(e) => setForm({ ...form, total_quantity: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>RFID tag ID (optional at creation)</label>
            <input
              value={form.rfid_tag_id}
              onChange={(e) => setForm({ ...form, rfid_tag_id: e.target.value })}
              placeholder="e.g. EQ-RFID-010"
            />
          </div>
          <button className="btn" type="submit">Add equipment</button>
        </form>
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
              <th></th>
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
                <td>
                  {(e.status === 'AVAILABLE' || e.status === 'MAINTENANCE') && (
                    <button className="btn-secondary btn" onClick={() => toggleMaintenance(e.equipment_id)}>
                      {e.status === 'MAINTENANCE' ? 'Restore' : 'Send to maintenance'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
