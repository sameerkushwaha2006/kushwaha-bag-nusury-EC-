import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { StaffAuthProvider, useStaffAuth } from '../../context/AuthContexts';
import { StaffLayout, StaffLoginPage, StaffForgotPasswordPage } from './StaffLayout';
import { StaffDashboard, StaffOrders, StaffStock, StaffCoupons } from './StaffPages';
import { StaffProducts, AddEditProductPage, StockMovementsPage } from './StaffProducts';
import PurchaseOrdersPage from './PurchaseOrdersPage';

const PlantCareTagPage = lazy(() => import('./PlantCareTagPage'));

function StaffGuard() {
  const { staff, loading } = useStaffAuth();
  if (loading) return <div className="spinner-wrap" role="status" aria-label="Loading staff session"><div className="spinner" /></div>;
  return staff ? <StaffLayout /> : <Navigate to="/staff/login" replace />;
}

export default function StaffRoutes() {
  return (
    <StaffAuthProvider>
      <Routes>
        <Route path="login" element={<StaffLoginPage />} />
        <Route path="forgot-password" element={<StaffForgotPasswordPage />} />
        <Route element={<StaffGuard />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="products" element={<StaffProducts />} />
          <Route path="products/:id/care-tag" element={<Suspense fallback={<p role="status">Loading care tag…</p>}><PlantCareTagPage /></Suspense>} />
          <Route path="products/:id/purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="products/:id/stock" element={<StockMovementsPage />} />
          <Route path="add-product" element={<AddEditProductPage />} />
          <Route path="edit-product/:id" element={<AddEditProductPage />} />
          <Route path="orders" element={<StaffOrders />} />
          <Route path="stock" element={<StaffStock />} />
          <Route path="coupons" element={<StaffCoupons />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </StaffAuthProvider>
  );
}
