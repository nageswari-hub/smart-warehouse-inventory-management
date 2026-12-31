import { api } from '../../api/client.js';

export const executiveApi = {
  getSummary: () => api.get('/executive/summary'),
  getTrends: (days = 14) => api.get(`/executive/trends?days=${days}`),
  getZones: (sortBy = '') => api.get(`/executive/zones${sortBy ? `?sortBy=${encodeURIComponent(sortBy)}` : ''}`),
  getActivity: (limit = 12, moduleName = '') => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (moduleName) params.set('module', moduleName);
    return api.get(`/executive/activity?${params.toString()}`);
  },
  exportUrl: '/api/executive/export'
};
