import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Adjunta automáticamente el token JWT en cada petición si existe sesión activa
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('agro_token') ||
    sessionStorage.getItem('agro_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
