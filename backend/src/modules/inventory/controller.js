import { getDb } from '../../db/store.js';
import { generateInventoryAlerts } from './alerts.js';
import { listSkus, createSku, adjustStock, listBatches, getAbcSummary } from './service.js';

const clientErrors = new Map([
  ['VALIDATION_ERROR', 400],
  ['INVALID_DELTA', 400],
  ['SKU_NOT_FOUND', 404],
  ['NOT_FOUND', 404],
  ['DUPLICATE_SKU', 409]
]);

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400, code: 'VALIDATION_ERROR' });
}

function respondWithError(res, operation, err) {
  const status = clientErrors.get(err?.code);
  const expected = status && status === err.status;
  if (!expected) console.error('[inventory]', operation, err);
  if (res.headersSent || res.writableEnded) return;
  if (expected) {
    return res.status(status).json({ error: err.code, message: err.message });
  }
  return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'An unexpected server error occurred' });
}

function controller(action, { status = 200, count = false } = {}) {
  return async (req, res) => {
    if (res.headersSent || res.writableEnded) return;
    try {
      const data = await action(req);
      if (res.headersSent || res.writableEnded) return;
      if (count) res.set('X-Total-Count', String(data.length));
      return res.status(status).json(data);
    } catch (err) {
      return respondWithError(res, action.name, err);
    }
  };
}

function readQuery(req, allowed) {
  const query = req.query ?? {};
  for (const [key, value] of Object.entries(query)) {
    if (!allowed.includes(key)) invalid('Unsupported query parameter: ' + key);
    if (typeof value !== 'string') invalid(key + ' must be a single string');
  }
  return query;
}

function requestBody(req) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('Request body must be a JSON object');
  }
  // The write services run the field validators before changing the store.
  return body;
}

function auditActor(user) {
  return user?.id ?? user?.username ?? user?.name ?? user?.email;
}

export const handleListSkus = controller(function inventoryList(req) {
  const query = readQuery(req, ['search', 'zoneId', 'abcClass', 'status', 'sortBy', 'sortOrder']);
  const zoneId = query.zoneId?.trim();
  if (zoneId && !getDb().zones.some((zone) => zone.id === zoneId)) invalid('Unknown zoneId');
  return listSkus(query);
}, { count: true });

export const handleCreateSku = controller(function inventoryCreate(req) {
  return createSku(requestBody(req), auditActor(req.user));
}, { status: 201 });

export const handleAdjustStock = controller(function inventoryAdjustment(req) {
  const id = req.params?.id;
  if (typeof id !== 'string' || !id.trim()) invalid('SKU id is required');
  return adjustStock(id.trim(), requestBody(req), auditActor(req.user));
});

const severityOrder = ['critical', 'warning', 'info'];
const alertTypes = [
  'low_stock', 'critical_stock', 'out_of_stock', 'dead_stock',
  'expired', 'expiring_soon', 'quarantined'
];

function matchesAlertType(alert, type) {
  if (type === 'critical_stock') return alert.type === 'low_stock' && alert.severity === 'critical';
  if (type === 'out_of_stock') return alert.type === 'low_stock' && alert.available === 0;
  return !type || alert.type === type;
}

export const handleGetAlerts = controller(function inventoryAlerts(req) {
  const query = readQuery(req, ['severity', 'type', 'skuId']);
  for (const [key, value] of Object.entries(query)) {
    if (!value.trim()) invalid(key + ' must not be blank');
  }
  const severity = query.severity?.trim().toLowerCase();
  const type = query.type?.trim().toLowerCase();
  const skuId = query.skuId?.trim().toUpperCase();
  if (severity && !severityOrder.includes(severity)) invalid('Invalid alert severity');
  if (type && !alertTypes.includes(type)) invalid('Invalid alert type');

  const { skus, batches } = getDb();
  return generateInventoryAlerts(skus, batches)
    .filter((alert) =>
      (!severity || alert.severity === severity) &&
      (!skuId || alert.skuId?.toUpperCase() === skuId) &&
      matchesAlertType(alert, type)
    )
    .sort((a, b) =>
      severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity) ||
      a.id.localeCompare(b.id)
    );
}, { count: true });

export const handleListBatches = controller(function inventoryBatches(req) {
  return listBatches(readQuery(req, ['search', 'status', 'skuId', 'zoneId', 'sortBy', 'sortOrder']));
}, { count: true });

export const handleGetAbcSummary = controller(function inventorySummary(req) {
  return getAbcSummary(readQuery(req, ['zoneId']));
});
