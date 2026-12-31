import { api } from '../../api/client.js';

export const executiveApi = {
  getSummary: () => api.get('/executive/summary'),
  getTrends: (days = 14) => api.get(`/executive/trends?days=${days}`),
  getZones: () => api.get('/executive/zones'),
  getActivity: (limit = 12) => api.get(`/executive/activity?limit=${limit}`),
  exportUrl: '/api/executive/export'
};
