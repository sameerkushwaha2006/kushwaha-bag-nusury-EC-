import './components/employee/workTasks.css';
import { lazy, Suspense, useEffect } from 'react';
import { managerAPI, ownerAPI } from './services/api';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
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

const OrderReceipt = lazy(() => import('./pages/customer/OrderReceipt'));
const DeliverySettings = lazy(() => import('./pages/owner/DeliverySettings'));
const OwnerOverview = lazy(() => import('./pages/owner/OwnerOverview'));
const CategoriesPage = lazy(() => import('./pages/owner/CategoriesPage'));
const OwnerLoginPage = lazy(() => import('./pages/owner/OwnerPages').then(module => ({ default: module.OwnerLoginPage })));
const OwnerLayout = lazy(() => import('./pages/owner/OwnerPages').then(module => ({ default: module.OwnerLayout })));
const OwnerEmployeesPage = lazy(() => import('./pages/owner/OwnerPages').then(module => ({ default: module.OwnerEmployeesPage })));
const EmployeeActivationPage = lazy(() => import('./pages/owner/OwnerPages').then(module => ({ default: module.EmployeeActivationPage })));
const StaffTasks = lazy(() => import('./components/employee/WorkTasks').then(module => ({ default: module.StaffTasks })));
const SupervisorTasks = lazy(() => import('./components/employee/WorkTasks').then(module => ({ default: module.SupervisorTasks })));

const CustomerMaliBookings = lazy(() => import('./components/employee/MaliBookings').then(module => ({ default: module.CustomerMaliBookings })));
const SupervisorMaliBookings = lazy(() => import('./components/employee/MaliBookings').then(module => ({ default: module.SupervisorMaliBookings })));
const ClinicianAppointments = lazy(() => import('./components/employee/MaliBookings').then(module => ({ default: module.ClinicianAppointments })));
const GardenProjects = lazy(() => import('./components/employee/GardenProjects'));
const SandboxReconciliation = lazy(() => import('./pages/owner/SandboxReconciliation'));
const Accounting = lazy(() => import('./components/employee/Accounting'));
const Support = lazy(() => import('./components/employee/Support'));
const CustomerPlantGuide = lazy(() => import('./components/employee/PlantGuide').then(module => ({ default: module.CustomerPlantGuide })));
const OwnerPlantGuide = lazy(() => import('./components/employee/PlantGuide').then(module => ({ default: module.OwnerPlantGuide })));
const DemandForecast = lazy(() => import('./components/employee/DemandForecast'));
const StockLedger = lazy(() => import('./components/employee/StockLedger'));
const PointOfSale = lazy(() => import('./components/employee/PointOfSale'));

function ManagerPointOfSale() {
  const { manager } = useManagerAuth();
  return <PointOfSale api={managerAPI} prefix="/manager/pos" allowDiscount={!manager?.permissions || manager.permissions.pricing === true}
    allowReturns={!manager?.permissions || manager.permissions.posReturns === true} />;
}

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
  const { pathname, search, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== 'POP' && !hash) window.scrollTo(0, 0);
  }, [pathname, search, hash, navigationType]);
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
              <Suspense fallback={<p role="status">Loading page…</p>}>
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
                <Route path="/orders/:id/receipt" element={<CustomerLayout><CustomerGuard><OrderReceipt /></CustomerGuard></CustomerLayout>} />
                <Route path="/orders" element={<CustomerLayout><CustomerGuard><OrdersPage /></CustomerGuard></CustomerLayout>} />
                <Route path="/profile" element={<CustomerLayout><CustomerGuard><ProfilePage /></CustomerGuard></CustomerLayout>} />
                <Route path="/plant-guide" element={<CustomerLayout><CustomerGuard><CustomerPlantGuide /></CustomerGuard></CustomerLayout>} />
                <Route path="/consultations" element={<CustomerLayout><CustomerGuard><CustomerMaliBookings key="consultations" doctor /></CustomerGuard></CustomerLayout>} />
                <Route path="/garden-projects" element={<CustomerLayout><CustomerGuard><GardenProjects /></CustomerGuard></CustomerLayout>} />
                <Route path="/support" element={<CustomerLayout><CustomerGuard><Support /></CustomerGuard></CustomerLayout>} />
                <Route path="/bookings" element={<CustomerLayout><CustomerGuard><CustomerMaliBookings /></CustomerGuard></CustomerLayout>} />
                <Route path="/wishlist" element={<CustomerLayout><CustomerGuard><WishlistPage /></CustomerGuard></CustomerLayout>} />

                {/* Staff Routes */}
                <Route path="/staff/login" element={<StaffLoginPage />} />
                <Route path="/staff/forgot-password" element={<StaffForgotPasswordPage />} />
                <Route path="/staff" element={<StaffGuard><StaffLayout /></StaffGuard>}>
                  <Route path="dashboard" element={<StaffDashboard />} />
                  <Route path="consultations" element={<ClinicianAppointments />} />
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
                  <Route path="pos" element={<ManagerPointOfSale />} />
                  <Route path="coupons" element={<StaffCoupons api={managerAPI} prefix="/manager/coupons" />} />
                  <Route path="inventory" element={<StockLedger api={managerAPI} prefix="/manager/inventory" />} />
                  <Route path="consultations" element={<SupervisorMaliBookings key="consultations" api={managerAPI} prefix="/manager/consultations" doctor />} />
                  <Route path="garden-projects" element={<GardenProjects api={managerAPI} prefix="/manager/garden-projects" />} />
                  <Route path="accounting" element={<Accounting api={managerAPI} prefix="/manager/accounting" />} />
                  <Route path="support" element={<Support api={managerAPI} prefix="/manager/support" />} />
                  <Route path="demand" element={<DemandForecast api={managerAPI} prefix="/manager/demand" />} />
                  <Route path="bookings" element={<SupervisorMaliBookings api={managerAPI} prefix="/manager/bookings" />} />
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
                  <Route path="delivery" element={<DeliverySettings />} />
                  <Route path="orders" element={<StaffOrders api={ownerAPI} listPath="/owner/orders" detailPrefix="/owner/orders" />} />
                  <Route path="coupons" element={<StaffCoupons api={ownerAPI} prefix="/owner/coupons" />} />
                  <Route path="pos" element={<PointOfSale api={ownerAPI} prefix="/owner/pos" />} />
                  <Route path="inventory" element={<StockLedger api={ownerAPI} prefix="/owner/inventory" />} />
                  <Route path="consultations" element={<SupervisorMaliBookings key="consultations" api={ownerAPI} prefix="/owner/consultations" doctor owner />} />
                  <Route path="garden-projects" element={<GardenProjects api={ownerAPI} prefix="/owner/garden-projects" />} />
                  <Route path="plant-guide" element={<OwnerPlantGuide />} />
                  <Route path="payments" element={<SandboxReconciliation />} />
                  <Route path="accounting" element={<Accounting api={ownerAPI} prefix="/owner/accounting" owner />} />
                  <Route path="support" element={<Support api={ownerAPI} prefix="/owner/support" owner />} />
                  <Route path="demand" element={<DemandForecast api={ownerAPI} prefix="/owner/demand" />} />
                  <Route path="bookings" element={<SupervisorMaliBookings api={ownerAPI} prefix="/owner/bookings" owner />} />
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
              </Suspense>
            </CartProvider>
          </ManagerAuthProvider>
        </StaffAuthProvider>
      </CustomerAuthProvider>
    </BrowserRouter>
  );
}