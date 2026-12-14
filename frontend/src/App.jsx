import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import './styles/global.css';
import './styles/nursery.css';

import { CustomerAuthProvider, useCustomerAuth } from './context/AuthContexts';
import { LanguageProvider } from './context/LanguageContext';
import { CartProvider } from './context/CartContext';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';

import HomePage from './pages/customer/HomePage';

const PrivacyPage = lazy(() => import('./pages/customer/PrivacyPage'));
const IdentifyPlantPage = lazy(() => import('./pages/customer/IdentifyPlantPage'));
const PlantCarePage = lazy(() => import('./pages/customer/PlantCarePage'));
const ShopPage = lazy(() => import('./pages/customer/ShopPage'));
const ProductDetailPage = lazy(() => import('./pages/customer/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/customer/CartCheckoutPages').then(m => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/customer/CartCheckoutPages').then(m => ({ default: m.CheckoutPage })));
const OrderSuccessPage = lazy(() => import('./pages/customer/CustomerPages').then(m => ({ default: m.OrderSuccessPage })));
const OrdersPage = lazy(() => import('./pages/customer/CustomerPages').then(m => ({ default: m.OrdersPage })));
const ProfilePage = lazy(() => import('./pages/customer/CustomerPages').then(m => ({ default: m.ProfilePage })));
const WishlistPage = lazy(() => import('./pages/customer/CustomerPages').then(m => ({ default: m.WishlistPage })));
const LoginPage = lazy(() => import('./pages/customer/AuthPages').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/customer/AuthPages').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/customer/AuthPages').then(m => ({ default: m.ForgotPasswordPage })));

const StaffRoutes = lazy(() => import('./pages/staff/StaffRoutes'));
const ManagerRoutes = lazy(() => import('./pages/manager/ManagerRoutes'));

// Guards
const CustomerGuard = ({ children }) => {
  const { user, loading } = useCustomerAuth();
  if (loading) return <PageLoading />;
  return user ? children : <Navigate to="/login" />;
};
function PageLoading() {
  return <div className="spinner-wrap" role="status" aria-label="Loading page"><div className="spinner" /></div>;
}

function CustomerLayout() {
  return (
    <CustomerAuthProvider>
      <CartProvider>
        <div className="storefront">
          <Navbar />
          <div className="storefront-content">
            <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
          </div>
          <Footer />
        </div>
      </CartProvider>
    </CustomerAuthProvider>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/staff/*" element={<StaffRoutes />} />
            <Route path="/manager/*" element={<ManagerRoutes />} />
            <Route element={<CustomerLayout />}>
              <Route index element={<HomePage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="plant-care/:id" element={<PlantCarePage />} />
              <Route path="product/:id" element={<ProductDetailPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="identify-plant" element={<CustomerGuard><IdentifyPlantPage /></CustomerGuard>} />
              <Route path="checkout" element={<CustomerGuard><CheckoutPage /></CustomerGuard>} />
              <Route path="order-success/:id" element={<CustomerGuard><OrderSuccessPage /></CustomerGuard>} />
              <Route path="orders" element={<CustomerGuard><OrdersPage /></CustomerGuard>} />
              <Route path="profile" element={<CustomerGuard><ProfilePage /></CustomerGuard>} />
              <Route path="wishlist" element={<CustomerGuard><WishlistPage /></CustomerGuard>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  );
}
