import { api } from '../../api/client.js';

export const inboundApi = {
  getSummary: () => api.get('/inbound/summary'),
  getPOs: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return api.get(`/inbound/purchase-orders${qs ? `?${qs}` : ''}`);
  },
  createPO: (body) => api.post('/inbound/purchase-orders', body),
  updatePOStatus: (id, status, qcStatus) => api.patch(`/inbound/purchase-orders/${id}/status`, { status, qcStatus }),
  receivePO: (id, quantity) => api.post(`/inbound/purchase-orders/${id}/receive`, { quantity }),
  getPutAwayTasks: () => api.get('/inbound/putaway-tasks'),
  updatePutAwayTask: (id, status) => api.patch(`/inbound/putaway-tasks/${id}`, { status })
};
