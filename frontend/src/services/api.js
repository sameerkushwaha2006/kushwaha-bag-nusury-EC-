import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';

function createRoleAPI(role, loginPath) {
  const api = axios.create({ baseURL: BASE, withCredentials: true });
  const tokenKey = `${role}Token`;
  api.interceptors.request.use(config => {
    const token = localStorage.getItem(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    if (!['get', 'head', 'options'].includes(config.method)) config.headers['X-Nursery-Session'] = '1';
    return config;
  });
  api.interceptors.response.use(response => response, error => {
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      localStorage.removeItem(tokenKey);
      if (window.location.pathname !== loginPath) window.location.href = loginPath;
    }
    return Promise.reject(error);
  });
  return api;
}

export const customerAPI = createRoleAPI('customer', '/login');
export const staffAPI = createRoleAPI('staff', '/staff/login');
export const managerAPI = createRoleAPI('manager', '/manager/login');
