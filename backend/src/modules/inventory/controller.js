import {
  listSkus,
  createSku,
  adjustStock,
  getAlerts,
  listBatches,
  getAbcSummary
} from './service.js';

export function handleListSkus(req, res) {
  res.json(listSkus(req.query));
}

export function handleCreateSku(req, res) {
  res.status(201).json(createSku(req.body));
}

export function handleAdjustStock(req, res) {
  res.json(adjustStock(req.params.id, req.body));
}

export function handleGetAlerts(_req, res) {
  res.json(getAlerts());
}

export function handleListBatches(_req, res) {
  res.json(listBatches());
}

export function handleGetAbcSummary(_req, res) {
  res.json(getAbcSummary());
}
