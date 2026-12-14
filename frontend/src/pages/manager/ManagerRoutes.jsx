import { Navigate, Route, Routes } from 'react-router-dom';
import { ManagerAuthProvider, useManagerAuth } from '../../context/AuthContexts';
import { ManagerLayout, ManagerLoginPage } from './ManagerLayout';
import { ManagerDashboard, ManagerAnalytics, ManagerStaff } from './ManagerPages1';
import { ManagerCustomers, ManagerOrders, ManagerStock, ManagerNotifications } from './ManagerPages2';

function ManagerGuard() {
  const { manager, loading } = useManagerAuth();
  if (loading) return <div className="spinner-wrap" role="status" aria-label="Loading manager session"><div className="spinner" /></div>;
  return manager ? <ManagerLayout /> : <Navigate to="/manager/login" replace />;
}

export default function ManagerRoutes() {
  return (
    <ManagerAuthProvider>
      <Routes>
        <Route path="login" element={<ManagerLoginPage />} />
        <Route element={<ManagerGuard />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ManagerDashboard />} />
          <Route path="staff" element={<ManagerStaff />} />
          <Route path="customers" element={<ManagerCustomers />} />
          <Route path="orders" element={<ManagerOrders />} />
          <Route path="analytics" element={<ManagerAnalytics />} />
          <Route path="stock" element={<ManagerStock />} />
          <Route path="notifications" element={<ManagerNotifications />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ManagerAuthProvider>
  );
}
