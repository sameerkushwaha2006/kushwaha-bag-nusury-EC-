import { createContext, useContext, useState, useEffect } from 'react';
import { customerAPI, staffAPI, managerAPI } from '../services/api';

async function revokeSession(api, path, token) {
  if (!token) return;
  try {
    await api.post(path, {}, { timeout: 5000, headers: { Authorization: `Bearer ${token}` } });
  } catch (error) {
    if (error.response?.status !== 401)
      window.alert('Signed out on this device. Server sign-out could not be confirmed.');
  }
}

// ===================== CUSTOMER =====================
const CustomerAuthContext = createContext();
export const CustomerAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('customerToken');
    if (token) customerAPI.get('/customer/auth/me').then(r => setUser(r.data.customer)).catch(() => localStorage.removeItem('customerToken')).finally(() => setLoading(false));
    else setLoading(false);
  }, []);
  const login = async (identifier, password) => {
    const value = identifier.trim();
    const identity = value.includes('@') ? { email: value } : { phone: value };
    const { data } = await customerAPI.post('/customer/auth/login', { ...identity, password });
    localStorage.setItem('customerToken', data.token);
    setUser(data.customer); return data;
  };
  const saveAuth = (token, customer) => {
    localStorage.setItem('customerToken', token);
    setUser(customer);
  };
  const logout = () => {
    const token = localStorage.getItem('customerToken');
    void revokeSession(customerAPI, '/customer/auth/logout', token);
    localStorage.removeItem('customerToken'); setUser(null); };
  const refreshUser = async () => { const { data } = await customerAPI.get('/customer/auth/me'); setUser(data.customer); };
  return <CustomerAuthContext.Provider value={{ user, loading, login, saveAuth, logout, refreshUser }}>{children}</CustomerAuthContext.Provider>;
};
export const useCustomerAuth = () => useContext(CustomerAuthContext);

// ===================== STAFF =====================
const StaffAuthContext = createContext();
export const StaffAuthProvider = ({ children }) => {
  const [staff, setStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('staffToken');
    if (token) staffAPI.get('/staff/auth/me').then(r => setStaff(r.data.staff)).catch(() => localStorage.removeItem('staffToken')).finally(() => setLoading(false));
    else setLoading(false);
  }, []);
  const login = async (email, password) => {
    const { data } = await staffAPI.post('/staff/auth/login', { email, password });
    localStorage.setItem('staffToken', data.token);
    setStaff(data.staff); return data;
  };
  const logout = () => {
    const token = localStorage.getItem('staffToken');
    void revokeSession(staffAPI, '/staff/auth/logout', token);
    localStorage.removeItem('staffToken'); setStaff(null); };
  return <StaffAuthContext.Provider value={{ staff, loading, login, logout }}>{children}</StaffAuthContext.Provider>;
};
export const useStaffAuth = () => useContext(StaffAuthContext);

// ===================== MANAGER =====================
const ManagerAuthContext = createContext();
export const ManagerAuthProvider = ({ children }) => {
  const [manager, setManager] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('managerToken');
    if (token) managerAPI.get('/manager/me').then(r => setManager(r.data.manager)).catch(() => localStorage.removeItem('managerToken')).finally(() => setLoading(false));
    else setLoading(false);
  }, []);
  const login = async (email, password) => {
    const { data } = await managerAPI.post('/manager/login', { email, password });
    localStorage.setItem('managerToken', data.token);
    setManager(data.manager); return data;
  };
  const logout = () => {
    const token = localStorage.getItem('managerToken');
    void revokeSession(managerAPI, '/manager/logout', token);
    localStorage.removeItem('managerToken'); setManager(null); };
  return <ManagerAuthContext.Provider value={{ manager, loading, login, logout }}>{children}</ManagerAuthContext.Provider>;
};
export const useManagerAuth = () => useContext(ManagerAuthContext);