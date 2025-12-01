import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
};

export const playersAPI = {
  getAll: (params) => api.get('/players', { params }),
  getById: (id) => api.get(`/players/${id}`),
  create: (playerData) => api.post('/players', playerData),
  update: (id, playerData) => api.put(`/players/${id}`, playerData),
  delete: (id) => api.delete(`/players/${id}`),
  getStats: (params) => api.get('/players/stats', { params }),
  getPerformance: (params) => api.get('/players/performance', { params }),
  getTeams: () => api.get('/players/teams'),
  getBowlingMetrics: (params) => api.get('/players/bowling-metrics', { params }),
  getMetricsByPairs: (pairs) => api.post('/players/metrics-by-pairs', { pairs }),
};

export const uploadAPI = {
  uploadCSV: (formData) => api.post('/upload/csv', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  getHistory: () => api.get('/upload/history'),
};

export const aiAPI = {
  getBestXI: (params) => api.get('/ai/best-xi', { params }),
  getRecommendations: (params) => api.get('/ai/recommendations', { params }),
  comparePlayers: (playerIds) => api.post('/ai/compare', { playerIds }),
};

// Legacy API for backward compatibility
export const legacyAPI = {
  health: () => api.get('/health'),
  matches: (params) => api.get('/matches', { params }),
  batting: (params) => api.get('/batting', { params }),
  bowling: (params) => api.get('/bowling', { params }),
};
