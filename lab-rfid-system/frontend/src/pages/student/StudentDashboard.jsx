import { useState } from 'react';
import { api, getSession } from '../../api/client';

/**
 * Phase 1 stand-in for the ESP32 kiosk: instead of a physical RFID reader,
 * the student types in a tag ID. Swapping this for real hardware later
 * means only replacing this input with a serial/HTTP listener — the
 * /api/rfid/*, /api/issue, /api/return endpoints don't change.
 */
export default function StudentDashboard() {
  const session = getSession();
  const [studentTag, setStudentTag] = useState('');
  const [equipmentTag, setEquipmentTag] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const handleScan = async () => {
    setError('');
    setMessage(null);
    try {
      const data = await api.studentScan(studentTag);
      setMessage(data.message + ` Session for ${data.student.name}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleIssue = async () => {
    setError('');
    setMessage(null);
    try {
      const data = await api.issueEquipment(studentTag, equipmentTag);
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReturn = async () => {
    setError('');
    setMessage(null);
    try {
      const data = await api.returnEquipment(studentTag, equipmentTag);
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Welcome, {session?.user?.name}</h1>
        <p>Simulated RFID kiosk — Phase 1 (no hardware attached yet)</p>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {message && <div className="success-banner">{message}</div>}

      <div className="card" style={{ maxWidth: 480, marginBottom: 20 }}>
        <h3 style={{ marginBottom: 14, fontSize: 15 }}>1. Lab entry scan</h3>
        <div className="field">
          <label>Student RFID tag</label>
          <input
            type="text"
            placeholder="e.g. STU-RFID-1001"
            value={studentTag}
            onChange={(e) => setStudentTag(e.target.value)}
          />
        </div>
        <button className="btn" onClick={handleScan} disabled={!studentTag}>
          Scan student card
        </button>
      </div>

      <div className="card" style={{ maxWidth: 480 }}>
        <h3 style={{ marginBottom: 14, fontSize: 15 }}>2. Issue / return equipment</h3>
        <div className="field">
          <label>Equipment RFID tag</label>
          <input
            type="text"
            placeholder="e.g. EQ-RFID-001"
            value={equipmentTag}
            onChange={(e) => setEquipmentTag(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" onClick={handleIssue} disabled={!studentTag || !equipmentTag}>
            Issue
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleReturn}
            disabled={!studentTag || !equipmentTag}
          >
            Return
          </button>
        </div>
      </div>
    </div>
  );
}
