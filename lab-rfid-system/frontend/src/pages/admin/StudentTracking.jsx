import { useEffect, useState } from 'react';
import { api } from '../../api/client';

const emptyForm = { name: '', email: '', department: '', password: '' };

export default function StudentTracking() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = () => api.listStudents().then(setStudents).catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.registerStudent(form);
      setForm(emptyForm);
      setSuccess('Student registered. Now assign an RFID tag on the RFID Registration page.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Student tracking</h1>
        <p>Registered students and their RFID binding status</p>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="card" style={{ maxWidth: 480, marginBottom: 24 }}>
        <h3 style={{ fontSize: 15, marginBottom: 14 }}>Register new student</h3>
        <form onSubmit={handleRegister}>
          <div className="field">
            <label>Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Department</label>
            <input
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Temporary password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button className="btn" type="submit">Register student</button>
        </form>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>RFID tag</th>
              <th>Borrow limit</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.student_id}>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td>{s.department || '—'}</td>
                <td>
                  {s.rfid_tag_id ? (
                    <span className="tag-id">{s.rfid_tag_id}</span>
                  ) : (
                    <span style={{ color: 'var(--warning)', fontSize: 12 }}>Not assigned</span>
                  )}
                </td>
                <td>{s.max_borrow_limit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
