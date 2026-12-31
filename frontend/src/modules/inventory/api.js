import { api } from '../../api/client.js';

export const inventoryApi = {
  getSkus: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return api.get(`/inventory/skus${qs ? `?${qs}` : ''}`);
  },
  createSku: (body) => api.post('/inventory/skus', body),
  adjustStock: (skuId, delta, reason) => api.patch(`/inventory/skus/${skuId}/adjust`, { delta, reason }),
  getAlerts: () => api.get('/inventory/alerts'),
  getBatches: () => api.get('/inventory/batches'),
  getAbcSummary: () => api.get('/inventory/abc-summary')
};
