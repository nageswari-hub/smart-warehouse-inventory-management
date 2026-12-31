import { Router } from 'express';
import { getDb } from '../../db/store.js';
import { createSku, listSkus } from './service.js';
import {
  handleAdjustStock,
  handleGetAlerts,
  handleListBatches,
  handleGetAbcSummary
} from './controller.js';

const router = Router();

const skuQueryKeys = new Set(['search', 'zoneId', 'abcClass', 'status', 'sortBy', 'sortOrder']);

router.get('/skus', (req, res, next) => {
  try {
    const query = req.query;
    if (Object.keys(query).some((key) => !skuQueryKeys.has(key))) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Unsupported SKU query parameter' });
    }

    const zoneId = typeof query.zoneId === 'string' ? query.zoneId.trim() : '';
    if (zoneId && !getDb().zones.some((zone) => zone.id === zoneId)) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Unknown zoneId' });
    }

    const items = listSkus(query);
    res.set('X-Total-Count', String(items.length));
    res.status(200).json(items);
  } catch (err) {
    if (err?.status === 400 && err.code === 'VALIDATION_ERROR') return next(err);
    // The shared error handler serializes the supplied message.
    next(new Error('Unable to list inventory SKUs'));
  }
});

router.post('/skus', (req, res, next) => {
  try {
    const actor = req.user?.id ?? req.user?.username ?? req.user?.name ?? req.user?.email;
    const sku = createSku(req.body, actor);
    res.status(201).json(sku);
  } catch (err) {
    if (err?.status === 400 && err.code === 'VALIDATION_ERROR') return next(err);
    if (err?.status === 409 && err.code === 'DUPLICATE_SKU') return next(err);
    next(new Error('Unable to create inventory SKU'));
  }
});

router.patch('/skus/:id/adjust', handleAdjustStock);
router.get('/alerts', handleGetAlerts);
router.get('/batches', handleListBatches);
router.get('/abc-summary', handleGetAbcSummary);

export default router;
