// frontend/src/services/api.ts
import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api', 
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Otomatis menyelipkan Token JWT ke setiap request setelah login sukses
API.interceptors.request.use(
  (config) => {
    // Diubah menjadi 'token' agar sinkron dengan yang disimpan oleh Login.tsx
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default API;