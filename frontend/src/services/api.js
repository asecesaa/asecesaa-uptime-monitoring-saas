import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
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
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('auth-storage');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  profile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
};

// Sites API
export const sitesAPI = {
  list: () => api.get('/sites'),
  get: (id) => api.get(`/sites/${id}`),
  create: (data) => api.post('/sites', data),
  update: (id, data) => api.put(`/sites/${id}`, data),
  delete: (id) => api.delete(`/sites/${id}`),
  pause: (id) => api.post(`/sites/${id}/pause`),
  resume: (id) => api.post(`/sites/${id}/resume`),
  check: (id) => api.post(`/sites/${id}/check`),
};

// Incidents API
export const incidentsAPI = {
  list: () => api.get('/incidents'),
  get: (id) => api.get(`/incidents/${id}`),
  create: (data) => api.post('/incidents', data),
  update: (id, data) => api.put(`/incidents/${id}`, data),
  resolve: (id) => api.post(`/incidents/${id}/resolve`),
  delete: (id) => api.delete(`/incidents/${id}`),
  addUpdate: (id, data) => api.post(`/incidents/${id}/updates`, data),
};

// Teams API
export const teamsAPI = {
  list: () => api.get('/teams'),
  get: (id) => api.get(`/teams/${id}`),
  create: (data) => api.post('/teams', data),
  update: (id, data) => api.put(`/teams/${id}`, data),
  delete: (id) => api.delete(`/teams/${id}`),
  inviteMember: (id, data) => api.post(`/teams/${id}/members`, data),
  removeMember: (teamId, memberId) => api.delete(`/teams/${teamId}/members/${memberId}`),
  updateMember: (teamId, memberId, data) => api.put(`/teams/${teamId}/members/${memberId}`, data),
};

// Plans API
export const plansAPI = {
  list: () => api.get('/plans'),
  get: (id) => api.get(`/plans/${id}`),
  subscribe: (id) => api.post(`/plans/${id}/subscribe`),
};

// Stats API
export const statsAPI = {
  dashboard: () => api.get('/stats/dashboard'),
  overview: () => api.get('/stats/overview'),
  history: (siteId, period) => api.get('/stats/history', { params: { siteId, period } }),
};

// Status Page API
export const statusPageAPI = {
  get: () => api.get('/status-page'),
  update: (data) => api.put('/status-page', data),
  settings: () => api.get('/status-page/settings'),
  updateSettings: (data) => api.put('/status-page/settings', data),
};

// Notifications API
export const notificationsAPI = {
  list: (params) => api.get('/notifications', { params }),
  stats: () => api.get('/notifications/stats'),
  delete: (id) => api.delete(`/notifications/${id}`),
  markRead: (id) => api.put(`/notifications/${id}/read`),
};

// Webhooks API
export const webhooksAPI = {
  list: () => api.get('/webhooks'),
  get: (id) => api.get(`/webhooks/${id}`),
  create: (data) => api.post('/webhooks', data),
  update: (id, data) => api.put(`/webhooks/${id}`, data),
  delete: (id) => api.delete(`/webhooks/${id}`),
  test: (id) => api.post(`/webhooks/${id}/test`),
};

// API Keys API
export const apiKeysAPI = {
  list: () => api.get('/api-keys'),
  create: (data) => api.post('/api-keys', data),
  revoke: (id) => api.delete(`/api-keys/${id}`),
};

// Settings API
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  updateNotifications: (data) => api.put('/settings/notifications', data),
};

export default api;

