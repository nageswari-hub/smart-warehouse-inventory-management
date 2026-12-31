import { api } from '../../api/client.js';

const inventoryPath = '/inventory';

function queryString(filters, keys) {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters?.[key];
    if (value == null) continue;
    if (typeof value !== 'string') throw new Error(key + ' must be a string');
    if (value.trim()) params.set(key, value.trim());
  }
  return params.size ? '?' + params.toString() : '';
}

async function request(send, signal) {
  signal?.throwIfAborted();
  try {
    return await send();
  } catch (error) {
    // The shared client throws Error with the backend message for HTTP failures.
    if (error instanceof TypeError) {
      throw new Error('Unable to reach inventory. Check your connection and try again.', { cause: error });
    }
    throw error;
  }
}

async function list(resource, filters, keys, { signal } = {}) {
  const path = inventoryPath + resource + queryString(filters, keys);
  const result = await request(() => api.get(path), signal);
  // The shared client cannot abort fetch. Discard stale reads after cancellation.
  signal?.throwIfAborted();
  return result;
}

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(field + ' must be a non-empty string');
  }
  return value.trim();
}

function numberField(value, field) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (!Number.isFinite(number)) throw new Error(field + ' must be a finite number');
  return number;
}

export function getSkus(filters, options) {
  return list('/skus', filters, ['search', 'zoneId', 'abcClass', 'status', 'sortBy', 'sortOrder'], options);
}

export async function createSku(payload, { signal } = {}) {
  const body = {
    name: requireText(payload?.name, 'name'),
    category: requireText(payload?.category, 'category')
  };
  for (const key of ['id', 'zoneId', 'bin', 'abcClass']) {
    if (payload[key] !== undefined) body[key] = requireText(payload[key], key);
  }
  const minimums = { onHand: 0, reserved: 0, unitCost: 0, reorderPoint: 1, maxCapacity: 10, velocity30d: 0 };
  for (const [key, minimum] of Object.entries(minimums)) {
    if (payload[key] === undefined) continue;
    body[key] = numberField(payload[key], key);
    if (body[key] < minimum) throw new Error(key + ' must be at least ' + minimum);
  }
  return request(() => api.post(inventoryPath + '/skus', body), signal);
}

export async function adjustStock(id, payload, options) {
  const skuId = requireText(id, 'SKU id');
  if (skuId === '.' || skuId === '..') throw new Error('Invalid SKU id');
  // The existing dashboard calls adjustStock(id, delta, reason).
  const legacy = typeof payload === 'number' || typeof payload === 'string';
  const delta = numberField(legacy ? payload : payload?.delta, 'delta');
  if (delta === 0) throw new Error('delta must be non-zero');
  const reason = legacy ? options : payload?.reason;
  const body = { delta };
  if (reason !== undefined) body.reason = requireText(reason, 'reason');
  const path = inventoryPath + '/skus/' + encodeURIComponent(skuId) + '/adjust';
  return request(() => api.patch(path, body), legacy ? undefined : options?.signal);
}

export function getAlerts(filters, options) {
  return list('/alerts', filters, ['severity', 'type', 'skuId'], options);
}

export function getBatches(filters, options) {
  return list('/batches', filters, ['search', 'status', 'skuId', 'zoneId', 'sortBy', 'sortOrder'], options);
}

export function getAbcSummary(filters, options) {
  return list('/abc-summary', filters, ['zoneId'], options);
}

export const inventoryApi = { getSkus, createSku, adjustStock, getAlerts, getBatches, getAbcSummary };
