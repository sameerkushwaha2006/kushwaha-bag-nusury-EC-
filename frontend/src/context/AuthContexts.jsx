import { createContext, useContext, useState, useEffect } from 'react';
import { customerAPI, staffAPI, managerAPI } from '../services/api';

// ===================== CUSTOMER =====================
const CustomerAuthContext = createContext();
export const CustomerAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    customerAPI.get('/customer/auth/me', { skipAuthRedirect: true })
      .then(r => setUser(r.data.customer))
      .catch(() => localStorage.removeItem('customerToken'))
      .finally(() => setLoading(false));
  }, []);
  const login = async (phone, password) => {
    const { data } = await customerAPI.post('/customer/auth/login', { phone, password });
    if (data.token) localStorage.setItem('customerToken', data.token);
    else localStorage.removeItem('customerToken');
    setUser(data.customer); return data;
  };
  const saveAuth = (token, customer) => {
    if (token) localStorage.setItem('customerToken', token);
    else localStorage.removeItem('customerToken');
    setUser(customer);
  };
  const logout = async () => {
    try {
      await customerAPI.post('/customer/auth/logout', null, { skipAuthRedirect: true });
    } catch {
      if (!localStorage.getItem('customerToken')) {
        window.alert('Logout complete nahi hua. Dobara try karo.');
        return false;
      }
    }
    localStorage.removeItem('customerToken');
    setUser(null);
    return true;
  };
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
    staffAPI.get('/staff/auth/me', { skipAuthRedirect: true })
      .then(r => setStaff(r.data.staff))
      .catch(() => localStorage.removeItem('staffToken'))
      .finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const { data } = await staffAPI.post('/staff/auth/login', { email, password });
    if (data.token) localStorage.setItem('staffToken', data.token);
    else localStorage.removeItem('staffToken');
    setStaff(data.staff); return data;
  };
  const logout = async () => {
    try {
      await staffAPI.post('/staff/auth/logout', null, { skipAuthRedirect: true });
    } catch {
      if (!localStorage.getItem('staffToken')) {
        window.alert('Logout complete nahi hua. Dobara try karo.');
        return false;
      }
    }
    localStorage.removeItem('staffToken');
    setStaff(null);
    return true;
  };
  return <StaffAuthContext.Provider value={{ staff, loading, login, logout }}>{children}</StaffAuthContext.Provider>;
};
export const useStaffAuth = () => useContext(StaffAuthContext);

// ===================== MANAGER =====================
const ManagerAuthContext = createContext();
export const ManagerAuthProvider = ({ children }) => {
  const [manager, setManager] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    managerAPI.get('/manager/me', { skipAuthRedirect: true })
      .then(r => setManager(r.data.manager))
      .catch(() => localStorage.removeItem('managerToken'))
      .finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const { data } = await managerAPI.post('/manager/login', { email, password });
    if (data.token) localStorage.setItem('managerToken', data.token);
    else localStorage.removeItem('managerToken');
    setManager(data.manager); return data;
  };
  const logout = async () => {
    try {
      await managerAPI.post('/manager/logout', null, { skipAuthRedirect: true });
    } catch {
      if (!localStorage.getItem('managerToken')) {
        window.alert('Logout complete nahi hua. Dobara try karo.');
        return false;
      }
    }
    localStorage.removeItem('managerToken');
    setManager(null);
    return true;
  };
  return <ManagerAuthContext.Provider value={{ manager, loading, login, logout }}>{children}</ManagerAuthContext.Provider>;
};
export const useManagerAuth = () => useContext(ManagerAuthContext);