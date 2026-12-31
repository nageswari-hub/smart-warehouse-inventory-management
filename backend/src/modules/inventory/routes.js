import { Router } from 'express';
import { getDb } from '../../db/store.js';
import { adjustStock, createSku, getAbcSummary, listBatches, listSkus } from './service.js';
import { generateInventoryAlerts } from './alerts.js';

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

function auditActor(user) {
  return user?.id ?? user?.username ?? user?.name ?? user?.email;
}

router.post('/skus', (req, res, next) => {
  try {
    const sku = createSku(req.body, auditActor(req.user));
    res.status(201).json(sku);
  } catch (err) {
    if (err?.status === 400 && err.code === 'VALIDATION_ERROR') return next(err);
    if (err?.status === 409 && err.code === 'DUPLICATE_SKU') return next(err);
    next(new Error('Unable to create inventory SKU'));
  }
});

router.patch('/skus/:id/adjust', (req, res, next) => {
  try {
    const sku = adjustStock(req.params.id, req.body, auditActor(req.user));
    res.status(200).json(sku);
  } catch (err) {
    if (err?.status === 400 && ['INVALID_DELTA', 'VALIDATION_ERROR'].includes(err.code)) return next(err);
    if (err?.status === 404 && err.code === 'SKU_NOT_FOUND') return next(err);
    next(new Error('Unable to adjust inventory stock'));
  }
});

const severityOrder = ['critical', 'warning', 'info'];
const alertTypes = ['low_stock', 'critical_stock', 'out_of_stock', 'dead_stock', 'expired', 'expiring_soon', 'quarantined'];

function matchesAlertType(alert, type) {
  // PR08 represents critical and unavailable stock as subsets of low_stock.
  if (type === 'critical_stock') return alert.type === 'low_stock' && alert.severity === 'critical';
  if (type === 'out_of_stock') return alert.type === 'low_stock' && alert.available === 0;
  return !type || alert.type === type;
}

router.get('/alerts', (req, res, next) => {
  try {
    const query = req.query;
    for (const [key, value] of Object.entries(query)) {
      if (!['severity', 'type', 'skuId'].includes(key) || typeof value !== 'string' || !value.trim()) {
        return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Expected a single non-empty severity, type or skuId' });
      }
    }
    const severity = query.severity?.trim().toLowerCase();
    const type = query.type?.trim().toLowerCase();
    const skuId = query.skuId?.trim().toUpperCase();
    if (severity && !severityOrder.includes(severity)) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Invalid alert severity' });
    }
    if (type && !alertTypes.includes(type)) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Invalid alert type' });
    }

    const { skus, batches } = getDb();
    const alerts = generateInventoryAlerts(skus, batches).filter((alert) =>
      (!severity || alert.severity === severity) &&
      (!skuId || alert.skuId?.toUpperCase() === skuId) &&
      matchesAlertType(alert, type)
    );
    alerts.sort((a, b) =>
      severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity) ||
      a.id.localeCompare(b.id)
    );
    res.set('X-Total-Count', String(alerts.length));
    res.status(200).json(alerts);
  } catch {
    next(new Error('Unable to list inventory alerts'));
  }
});

const batchQueryKeys = new Set(['search', 'status', 'skuId', 'zoneId', 'sortBy', 'sortOrder']);

router.get('/batches', (req, res, next) => {
  try {
    if (Object.keys(req.query).some((key) => !batchQueryKeys.has(key))) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Unsupported batch query parameter' });
    }
    const items = listBatches(req.query);
    res.set('X-Total-Count', String(items.length));
    res.status(200).json(items);
  } catch (err) {
    if (err?.status === 400 && err.code === 'VALIDATION_ERROR') return next(err);
    next(new Error('Unable to list inventory batches'));
  }
});

router.get('/abc-summary', (req, res, next) => {
  try {
    if (Object.keys(req.query).some((key) => key !== 'zoneId')) {
      return next({ status: 400, code: 'VALIDATION_ERROR', message: 'Unsupported ABC summary query parameter' });
    }
    res.status(200).json(getAbcSummary(req.query));
  } catch (err) {
    if (err?.status === 400 && err.code === 'VALIDATION_ERROR') return next(err);
    next(new Error('Unable to summarize inventory'));
  }
});

export default router;
