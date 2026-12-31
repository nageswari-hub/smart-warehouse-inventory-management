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

export function handleCreateSku(req, res, next) {
  try {
    res.status(201).json(createSku(req.body));
  } catch (err) {
    next(err);
  }
}

export function handleAdjustStock(req, res, next) {
  try {
    res.json(adjustStock(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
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
