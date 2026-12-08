import OwnerOverview from './pages/owner/OwnerOverview';
import { StaffTasks, SupervisorTasks } from './components/employee/WorkTasks';
import { managerAPI, ownerAPI } from './services/api';
import CategoriesPage from './pages/owner/CategoriesPage';
import { OwnerLoginPage, OwnerLayout, OwnerEmployeesPage, EmployeeActivationPage } from './pages/owner/OwnerPages';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import '../src/styles/global.css';

import { CustomerAuthProvider, StaffAuthProvider, ManagerAuthProvider, useCustomerAuth, useStaffAuth, useManagerAuth } from './context/AuthContexts';
import { CartProvider } from './context/CartContext';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';

// Customer pages
import HomePage from './pages/customer/HomePage';
import ShopPage from './pages/customer/ShopPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import { CartPage, CheckoutPage } from './pages/customer/CartCheckoutPages';
import { OrderSuccessPage, OrdersPage, ProfilePage, WishlistPage } from './pages/customer/CustomerPages';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/customer/AuthPages';

// Staff
import { StaffLoginPage, StaffLayout, StaffForgotPasswordPage } from './pages/staff/StaffLayout';
import { StaffDashboard, StaffOrders, StaffStock, StaffCoupons } from './pages/staff/StaffPages';
import { StaffProducts, AddEditProductPage } from './pages/staff/StaffProducts';

// Manager
import { ManagerLoginPage, ManagerLayout } from './pages/manager/ManagerLayout';
import { ManagerDashboard, ManagerAnalytics, ManagerStaff } from './pages/manager/ManagerPages1';
import { ManagerCustomers, ManagerStock, ManagerNotifications } from './pages/manager/ManagerPages2';

// Guards
const CustomerGuard = ({ children }) => {
  const location = useLocation();
  const { user, loading } = useCustomerAuth();
  if (loading) return <div style={{display:'flex',justifyContent:'center',padding:60}}><div className="spinner"/></div>;
  return user ? children : <Navigate to="/login" replace state={{ returnTo: location.pathname }} />;
};
const StaffGuard = ({ children }) => {
  const { staff, loading } = useStaffAuth();
  if (loading) return <div style={{display:'flex',justifyContent:'center',padding:60}}><div className="spinner"/></div>;
  return staff ? children : <Navigate to="/staff/login" />;
};
const ManagerGuard = ({ children }) => {
  const { manager, loading } = useManagerAuth();
  if (loading) return <div style={{display:'flex',justifyContent:'center',padding:60}}><div className="spinner"/></div>;
  return manager ? children : <Navigate to="/manager/login" />;
};

// Customer layout wrapper
function CustomerLayout({ children }) {
  return <><Navbar />{children}<Footer /></>;
}

function ManagerProductEditor() {
  const { manager } = useManagerAuth();
  return <AddEditProductPage api={managerAPI} prefix="/manager/catalogue" portal="/manager"
    allowPricing={!manager?.permissions || manager.permissions.pricing === true}
    allowStock={!manager?.permissions || manager.permissions.inventory === true} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <CustomerAuthProvider>
        <StaffAuthProvider>
          <ManagerAuthProvider>
            <CartProvider>
              <Routes>
                {/* Customer Routes */}
                <Route path="/" element={<CustomerLayout><HomePage /></CustomerLayout>} />
                <Route path="/shop" element={<CustomerLayout><ShopPage /></CustomerLayout>} />
                <Route path="/product/:id" element={<CustomerLayout><ProductDetailPage /></CustomerLayout>} />
                <Route path="/cart" element={<CustomerLayout><CartPage /></CustomerLayout>} />
                <Route path="/login" element={<CustomerLayout><LoginPage /></CustomerLayout>} />
                <Route path="/register" element={<CustomerLayout><RegisterPage /></CustomerLayout>} />
                <Route path="/forgot-password" element={<CustomerLayout><ForgotPasswordPage /></CustomerLayout>} />
                <Route path="/checkout" element={<CustomerLayout><CustomerGuard><CheckoutPage /></CustomerGuard></CustomerLayout>} />
                <Route path="/order-success/:id" element={<CustomerLayout><CustomerGuard><OrderSuccessPage /></CustomerGuard></CustomerLayout>} />
                <Route path="/orders" element={<CustomerLayout><CustomerGuard><OrdersPage /></CustomerGuard></CustomerLayout>} />
                <Route path="/profile" element={<CustomerLayout><CustomerGuard><ProfilePage /></CustomerGuard></CustomerLayout>} />
                <Route path="/wishlist" element={<CustomerLayout><CustomerGuard><WishlistPage /></CustomerGuard></CustomerLayout>} />

                {/* Staff Routes */}
                <Route path="/staff/login" element={<StaffLoginPage />} />
                <Route path="/staff/forgot-password" element={<StaffForgotPasswordPage />} />
                <Route path="/staff" element={<StaffGuard><StaffLayout /></StaffGuard>}>
                  <Route path="dashboard" element={<StaffDashboard />} />
                  <Route path="tasks" element={<StaffTasks />} />
                  <Route path="products" element={<StaffProducts />} />
                  <Route path="add-product" element={<AddEditProductPage />} />
                  <Route path="edit-product/:id" element={<AddEditProductPage />} />
                  <Route path="orders" element={<StaffOrders />} />
                  <Route path="stock" element={<StaffStock />} />
                  <Route path="coupons" element={<StaffCoupons />} />
                  <Route index element={<Navigate to="tasks" replace />} />
                </Route>

                {/* Manager Routes */}
                <Route path="/manager/login" element={<ManagerLoginPage />} />
                <Route path="/manager" element={<ManagerGuard><ManagerLayout /></ManagerGuard>}>
                  <Route path="dashboard" element={<ManagerDashboard />} />
                  <Route path="tasks" element={<SupervisorTasks api={managerAPI} prefix="/manager/tasks" />} />
                  <Route path="staff" element={<ManagerStaff />} />
                  <Route path="customers" element={<ManagerCustomers />} />
                  <Route path="orders" element={<StaffOrders api={managerAPI} listPath="/orders/manager/all" detailPrefix="/manager/orders" />} />
                  <Route path="analytics" element={<ManagerAnalytics />} />
                  <Route path="stock" element={<ManagerStock />} />
                  <Route path="notifications" element={<ManagerNotifications />} />
                  <Route path="categories" element={<CategoriesPage api={managerAPI} prefix="/manager/categories" />} />
                  <Route path="products" element={<StaffProducts api={managerAPI} prefix="/manager/catalogue" portal="/manager" />} />
                  <Route path="add-product" element={<ManagerProductEditor />} />
                  <Route path="edit-product/:id" element={<ManagerProductEditor />} />
                  <Route index element={<Navigate to="dashboard" />} />
                </Route>

                <Route path="/owner/login" element={<OwnerLoginPage />} />
                <Route path="/owner" element={<OwnerLayout />}>
                  <Route index element={<Navigate to="overview" replace />} />
                  <Route path="overview" element={<OwnerOverview />} />
                  <Route path="orders" element={<StaffOrders api={ownerAPI} listPath="/owner/orders" detailPrefix="/owner/orders" />} />
                  <Route path="coupons" element={<StaffCoupons api={ownerAPI} prefix="/owner/coupons" />} />
                  <Route path="tasks" element={<SupervisorTasks api={ownerAPI} prefix="/owner/tasks" />} />
                  <Route path="employees" element={<OwnerEmployeesPage />} />
                  <Route path="categories" element={<CategoriesPage />} />
                  <Route path="products" element={<StaffProducts api={ownerAPI} prefix="/owner/catalogue" portal="/owner" />} />
                  <Route path="add-product" element={<AddEditProductPage api={ownerAPI} prefix="/owner/catalogue" portal="/owner" allowStock />} />
                  <Route path="edit-product/:id" element={<AddEditProductPage api={ownerAPI} prefix="/owner/catalogue" portal="/owner" allowStock />} />
                </Route>
                <Route path="/employees/activate" element={<EmployeeActivationPage />} />

                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </CartProvider>
          </ManagerAuthProvider>
        </StaffAuthProvider>
      </CustomerAuthProvider>
    </BrowserRouter>
  );
}