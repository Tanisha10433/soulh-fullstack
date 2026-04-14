import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080',
});

// Automatically attach JWT to every request if we have one
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('soulh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
