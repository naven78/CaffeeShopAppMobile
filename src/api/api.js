import axios from 'axios';
import Constants from 'expo-constants';

const getServerIP = () => {
  const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (expoHost && expoHost !== 'localhost' && expoHost !== '127.0.0.1') {
    return expoHost;
  }
  // Android Emulator
  if (Constants.platform?.android) return '10.0.2.2';
  // Fallback
  return 'localhost';
};

export const SERVER_IP = getServerIP();
export const API_BASE_URL = `http://${SERVER_IP}:5230/api`;
const API = API_BASE_URL;

export const getServerInfo = () =>
  axios.get(`${API}/server-info`);

// ===== AUTH =====
export const loginApi = ({ username, password }) =>
  axios.post(`${API}/auth/login`, { username, password });

export const registerApi = ({ username, password }) =>
  axios.post(`${API}/auth/register`, { username, password });

export const getProfile = (username) =>
  axios.get(`${API}/auth/profile/${username}`);

export const updateProfile = (username, data) =>
  axios.put(`${API}/auth/profile/${username}`, data);

// ===== PRODUCTS =====
export const getProducts = () =>
  axios.get(`${API}/products`);

export const createProduct = (data) =>
  axios.post(`${API}/products`, data);

export const updateProduct = (id, data) =>
  axios.put(`${API}/products/${id}`, data);

export const deleteProduct = (id) =>
  axios.delete(`${API}/products/${id}`);

export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return axios.post(`${API}/products/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ===== REVIEWS =====
export const getReviews = (productId) =>
  axios.get(`${API}/reviews/${productId}`);f

export const submitReview = (data) =>
  axios.post(`${API}/reviews`, data);

// ===== ORDERS =====
export const createOrder = (data) =>
  axios.post(`${API}/orders`, data);

export const getOrders = () =>
  axios.get(`${API}/orders`);

export const getMyOrders = (username) =>
  axios.get(`${API}/orders/my/${username}`);

export const updateOrder = (id, data) =>
  axios.put(`${API}/orders/${id}`, data);

// ===== ADMIN: USERS =====
export const getAllUsers = () =>
  axios.get(`${API}/users`);

export const updateUserRole = (id, role) =>
  axios.put(`${API}/users/${id}/role`, { role });

export const resetUserPassword = (id, newPassword) =>
  axios.put(`${API}/users/${id}/reset-password`, { newPassword });

export const deleteUser = (id) =>
  axios.delete(`${API}/users/${id}`);

// ===== CHAT =====
export const getChatHistory = (username) =>
  axios.get(`${API}/chat/history/${username}`);

export const getChatUsers = () =>
  axios.get(`${API}/chat/users`);

// ===== PROMO CODES =====
export const getPromoCodes = () =>
  axios.get(`${API}/promo`);

export const createPromoCode = (data) =>
  axios.post(`${API}/promo`, data);

export const updatePromoCode = (id, data) =>
  axios.put(`${API}/promo/${id}`, data);

export const deletePromoCode = (id) =>
  axios.delete(`${API}/promo/${id}`);

export const validatePromoCode = (code, orderTotal) =>
  axios.post(`${API}/promo/validate`, { code, orderTotal });

// ===== LOYALTY POINTS =====
export const getLoyaltyBalance = (username) =>
  axios.get(`${API}/loyalty/${username}`);

export const getLoyaltyHistory = (username) =>
  axios.get(`${API}/loyalty/${username}/history`);

export const getLoyaltyLeaderboard = () =>
  axios.get(`${API}/loyalty/admin/leaderboard`);

// ===== POPUP CONFIG =====
export const getPopupConfig = () =>
  axios.get(`${API}/popup/config`);

export const updatePopupConfig = (data) =>
  axios.put(`${API}/popup/config`, data);

// ===== PAYMENT =====
export const getOrderForPayment = (orderId) =>
  axios.get(`${API}/payment/order/${orderId}`);

export const confirmPayment = (orderId) =>
  axios.post(`${API}/payment/confirm/${orderId}`);

// ===== NEWS =====
export const getNews = (includeDrafts = false) =>
  axios.get(`${API}/news`, { params: { includeDrafts } });

export const createNews = (data) =>
  axios.post(`${API}/news`, data);

export const updateNews = (id, data) =>
  axios.put(`${API}/news/${id}`, data);

export const deleteNews = (id) =>
  axios.delete(`${API}/news/${id}`);

// ===== CONTACT MESSAGES =====
export const submitContactMessage = (data) =>
  axios.post(`${API}/contact`, data);

export const getContactMessages = () =>
  axios.get(`${API}/contact`);

export const markContactMessageRead = (id) =>
  axios.put(`${API}/contact/${id}/read`);

export const deleteContactMessage = (id) =>
  axios.delete(`${API}/contact/${id}`);
