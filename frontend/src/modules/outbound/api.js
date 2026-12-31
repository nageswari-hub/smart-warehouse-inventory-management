import { api } from '../../api/client.js';

export const outboundApi = {
  getSummary: () => api.get('/outbound/summary'),
  getOrders: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return api.get(`/outbound/orders${qs ? `?${qs}` : ''}`);
  },
  createOrder: (body) => api.post('/outbound/orders', body),
  updateOrderStatus: (id, status, picker) => api.patch(`/outbound/orders/${id}/status`, { status, picker }),
  getDispatches: () => api.get('/outbound/dispatches'),
  updateDispatchStatus: (id, status) => api.patch(`/outbound/dispatches/${id}/status`, { status })
};
