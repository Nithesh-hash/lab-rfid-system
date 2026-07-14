// In local dev, Vite's proxy handles '/api' -> localhost:4000.
// In production (Vercel), set VITE_API_URL to your deployed backend's URL,
// e.g. https://lab-rfid-backend.onrender.com/api
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('lab_token');
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    // no body
  }

  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  studentLogin: (email, password) =>
    request('/auth/student/login', { method: 'POST', body: { email, password }, auth: false }),
  adminLogin: (username, password) =>
    request('/auth/admin/login', { method: 'POST', body: { username, password }, auth: false }),

  listEquipment: (params = '') => request(`/equipment${params}`),
  createEquipment: (payload) => request('/equipment', { method: 'POST', body: payload }),
  setMaintenance: (id) => request(`/equipment/${id}/maintenance`, { method: 'PATCH' }),

  listStudents: () => request('/students'),
  registerStudent: (payload) => request('/auth/student/register', { method: 'POST', body: payload }),

  registerTag: (payload) => request('/rfid/register', { method: 'POST', body: payload }),
  studentScan: (rfid_tag_id) => request('/rfid/student-scan', { method: 'POST', body: { rfid_tag_id } }),
  equipmentScan: (rfid_tag_id) => request('/rfid/equipment-scan', { method: 'POST', body: { rfid_tag_id } }),
  issueEquipment: (student_rfid, equipment_rfid) =>
    request('/issue', { method: 'POST', body: { student_rfid, equipment_rfid } }),
  returnEquipment: (student_rfid, equipment_rfid) =>
    request('/return', { method: 'POST', body: { student_rfid, equipment_rfid } }),

  myTransactions: () => request('/transactions/mine'),
  allTransactions: (params = '') => request(`/transactions${params}`),
  overdueTransactions: () => request('/transactions/overdue'),

  dashboardStats: () => request('/admin/stats'),
  syncCheck: () => request('/admin/sync-check')
};

export function saveSession(token, user, role) {
  localStorage.setItem('lab_token', token);
  localStorage.setItem('lab_user', JSON.stringify(user));
  localStorage.setItem('lab_role', role);
}

export function getSession() {
  const token = localStorage.getItem('lab_token');
  const user = localStorage.getItem('lab_user');
  const role = localStorage.getItem('lab_role');
  if (!token || !user) return null;
  return { token, user: JSON.parse(user), role };
}

export function clearSession() {
  localStorage.removeItem('lab_token');
  localStorage.removeItem('lab_user');
  localStorage.removeItem('lab_role');
}
