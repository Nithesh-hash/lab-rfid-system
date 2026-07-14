import { useEffect, useState } from 'react';
import { api } from '../../api/client';

export default function RFIDRegistration() {
  const [entityType, setEntityType] = useState('STUDENT');
  const [entityId, setEntityId] = useState('');
  const [tagId, setTagId] = useState('');
  const [students, setStudents] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.listStudents().then(setStudents).catch(() => {});
    api.listEquipment().then(setEquipment).catch(() => {});
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await api.registerTag({
        rfid_tag_id: tagId,
        entity_type: entityType,
        entity_id: Number(entityId)
      });
      setSuccess(res.message);
      setTagId('');
      setEntityId('');
    } catch (err) {
      setError(err.message);
    }
  };

  const options = entityType === 'STUDENT' ? students : equipment;

  return (
    <div>
      <div className="page-header">
        <h1>RFID registration</h1>
        <p>
          Bind a physical RFID tag to a student ID card or a piece of equipment. Duplicate tag
          registration is rejected automatically (Novelty 3 guard).
        </p>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="card" style={{ maxWidth: 480 }}>
        <form onSubmit={handleRegister}>
          <div className="field">
            <label>Bind tag to</label>
            <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setEntityId(''); }}>
              <option value="STUDENT">Student</option>
              <option value="EQUIPMENT">Equipment</option>
            </select>
          </div>

          <div className="field">
            <label>{entityType === 'STUDENT' ? 'Student' : 'Equipment'}</label>
            <select value={entityId} onChange={(e) => setEntityId(e.target.value)} required>
              <option value="">Select…</option>
              {options.map((o) => (
                <option
                  key={entityType === 'STUDENT' ? o.student_id : o.equipment_id}
                  value={entityType === 'STUDENT' ? o.student_id : o.equipment_id}
                >
                  {o.name}
                  {entityType === 'STUDENT' ? ` (${o.email})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>RFID tag ID</label>
            <input
              value={tagId}
              onChange={(e) => setTagId(e.target.value)}
              placeholder={entityType === 'STUDENT' ? 'STU-RFID-1001' : 'EQ-RFID-006'}
              required
            />
          </div>

          <button className="btn" type="submit">Bind tag</button>
        </form>
      </div>
    </div>
  );
}
