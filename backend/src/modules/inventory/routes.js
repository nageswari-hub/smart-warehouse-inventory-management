import { Router } from 'express';
import {
  listSkus,
  createSku,
  adjustStock,
  getAlerts,
  listBatches,
  getAbcSummary
} from './service.js';

const router = Router();

router.get('/skus', (req, res) => {
  res.json(listSkus(req.query));
});

router.post('/skus', (req, res, next) => {
  try {
    res.status(201).json(createSku(req.body));
  } catch (err) {
    next(err);
  }
});

router.patch('/skus/:id/adjust', (req, res, next) => {
  try {
    res.json(adjustStock(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.get('/alerts', (_req, res) => {
  res.json(getAlerts());
});

router.get('/batches', (_req, res) => {
  res.json(listBatches());
});

router.get('/abc-summary', (_req, res) => {
  res.json(getAbcSummary());
});

export default router;
