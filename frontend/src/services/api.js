import axios from 'axios';

import demoAdapter from '../demo/demoAdapter';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

// A production build with no API configured (the hosted preview) runs in demo
// mode: the catalog is served from a bundled snapshot. VITE_DEMO_MODE forces it.
export const DEMO_MODE =
  import.meta.env.VITE_DEMO_MODE === 'true' ||
  (import.meta.env.PROD && !import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000, // don't leave users waiting forever on a slow network
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  ...(DEMO_MODE && { adapter: demoAdapter }),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Session expired: clear storage AND tell the app (AuthContext listens),
    // so the UI doesn't keep showing a logged-in user with a dead token.
    if (error.response?.status === 401 && localStorage.getItem('auth_token')) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export default api;

export const authAPI = {
  register: (data) => api.post('/register', data),
  login: (data) => api.post('/login', data),
  demoAdmin: () => api.post('/demo/admin'),
  logout: () => api.post('/logout'),
  profile: () => api.get('/profile'),
  updateProfile: (data) => api.put('/profile', data),
  forgotPassword: (email) => api.post('/forgot-password', { email }),
  resetPassword: (data) => api.post('/reset-password', data),
  verifyEmail: (code) => api.post('/email/verify', { code }),
  resendCode: () => api.post('/email/resend'),
};

/** Crashes in the browser are emailed to the owner (live build only). */
export const reportClientError = (report) => api.post('/client-errors', report);

export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  products: (params) => api.get('/admin/products', { params }),
  // multipart so an image can be attached; update is a POST for the same reason
  saveProduct: (id, formData) =>
    api.post(id ? `/admin/products/${id}` : '/admin/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  orders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, status) => api.patch(`/admin/orders/${id}/status`, { status }),
};

export const productAPI = {
  list: (params) => api.get('/products', { params }),
  show: (slug) => api.get(`/products/${slug}`),
  reviews: (slug) => api.get(`/products/${slug}/reviews`),
};

export const categoryAPI = {
  list: () => api.get('/categories'),
  show: (slug) => api.get(`/categories/${slug}`),
};

export const cartAPI = {
  get: () => api.get('/cart'),
  add: (data) => api.post('/cart/add', data),
  update: (itemId, data) => api.put(`/cart/items/${itemId}`, data),
  remove: (itemId) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete('/cart'),
};

export const addressAPI = {
  list: () => api.get('/addresses'),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  remove: (id) => api.delete(`/addresses/${id}`),
};

export const orderAPI = {
  list: () => api.get('/orders'),
  show: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  cancel: (id) => api.post(`/orders/${id}/cancel`),
  track: (id) => api.get(`/orders/${id}/track`),
  pay: (id, gateway) => api.post(`/orders/${id}/pay`, { gateway }),
};

export const couponAPI = {
  validate: (code, subtotal) => api.post('/coupons/validate', { code, subtotal }),
};

export const wishlistAPI = {
  list: () => api.get('/wishlist'),
  toggle: (productId) => api.post('/wishlist/toggle', { product_id: productId }),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
};

export const newsletterAPI = {
  subscribe: (email) => api.post('/newsletter', { email }),
};

export const reviewAPI = {
  create: (data) => api.post('/reviews', data),
  myReviews: () => api.get('/my-reviews'),
};