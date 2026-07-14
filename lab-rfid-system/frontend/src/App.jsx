import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { getSession } from './api/client';
import Sidebar from './components/Sidebar';

import Login from './pages/Login';
import StudentDashboard from './pages/student/StudentDashboard';
import EquipmentAvailability from './pages/student/EquipmentAvailability';
import BorrowedEquipment from './pages/student/BorrowedEquipment';
import History from './pages/student/History';

import AdminDashboard from './pages/admin/AdminDashboard';
import EquipmentManagement from './pages/admin/EquipmentManagement';
import StudentTracking from './pages/admin/StudentTracking';
import TransactionMonitoring from './pages/admin/TransactionMonitoring';
import RFIDRegistration from './pages/admin/RFIDRegistration';

function ProtectedLayout({ requiredRole }) {
  const session = getSession();
  if (!session) return <Navigate to="/login" replace />;
  if (requiredRole && session.role !== requiredRole) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/student'} replace />;
  }
  return (
    <div className="app-shell">
      <Sidebar role={session.role} userName={session.user.name} />
      <div className="main-content">
        <Outlet />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedLayout requiredRole="student" />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/equipment" element={<EquipmentAvailability />} />
          <Route path="/student/borrowed" element={<BorrowedEquipment />} />
          <Route path="/student/history" element={<History />} />
        </Route>

        <Route element={<ProtectedLayout requiredRole="admin" />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/equipment" element={<EquipmentManagement />} />
          <Route path="/admin/students" element={<StudentTracking />} />
          <Route path="/admin/transactions" element={<TransactionMonitoring />} />
          <Route path="/admin/rfid" element={<RFIDRegistration />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
