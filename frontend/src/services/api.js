import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';

// --- CUSTOMER API ---
export const customerAPI = axios.create({ baseURL: BASE });
customerAPI.interceptors.request.use(cfg => {
  const token = localStorage.getItem('customerToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
customerAPI.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.removeItem('customerToken'); if (window.location.pathname !== '/login') window.location.href = '/login'; }
  return Promise.reject(err);
});

// --- STAFF API ---
export const staffAPI = axios.create({ baseURL: BASE });
staffAPI.interceptors.request.use(cfg => {
  const token = localStorage.getItem('staffToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
staffAPI.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.removeItem('staffToken'); if (window.location.pathname !== '/staff/login') window.location.href = '/staff/login'; }
  return Promise.reject(err);
});

// --- MANAGER API ---
export const managerAPI = axios.create({ baseURL: BASE });
managerAPI.interceptors.request.use(cfg => {
  const token = localStorage.getItem('managerToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
managerAPI.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.removeItem('managerToken'); if (window.location.pathname !== '/manager/login') window.location.href = '/manager/login'; }
  return Promise.reject(err);
});
export const ownerAPI = axios.create({ baseURL: BASE });
ownerAPI.interceptors.request.use(config => {
  const token = sessionStorage.getItem('ownerToken');
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
