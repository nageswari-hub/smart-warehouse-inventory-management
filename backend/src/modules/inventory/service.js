import { getDb, nextId, appendAudit } from '../../db/store.js';
import { calculateAvailable, calculateStockValue, classifyStock, enrichSku } from './enrichment.js';
import { calculateDaysUntilExpiry } from './alerts.js';
import { validateSkuPayload, validateStockAdjustment } from './validators.js';

function inventoryError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

function queryText(query, key, allowed) {
  const value = query?.[key];
  if (value == null) return '';
  if (typeof value !== 'string') {
    throw inventoryError(400, 'VALIDATION_ERROR', key + ' must be a string');
  }
  const text = value.trim();
  if (!text || !allowed) return text;
  const match = allowed.find((option) => option.toLowerCase() === text.toLowerCase());
  if (!match) {
    throw inventoryError(400, 'VALIDATION_ERROR', key + ' must be one of: ' + allowed.join(', '));
  }
  return match;
}

export function listSkus(query = {}) {
  const search = queryText(query, 'search').toLowerCase();
  const zoneId = queryText(query, 'zoneId');
  const abcClass = queryText(query, 'abcClass', ['A', 'B', 'C']);
  const status = queryText(query, 'status', ['critical', 'low', 'healthy', 'dead']);
  const sortBy = queryText(query, 'sortBy', ['name', 'available', 'stockValue']);
  const sortOrder = queryText(query, 'sortOrder', ['asc', 'desc']);

  const items = [];
  for (const sku of getDb().skus) {
    if (zoneId && sku.zoneId !== zoneId) continue;
    if (abcClass && sku.abcClass !== abcClass) continue;
    if (search) {
      const fields = [sku.id, sku.name, sku.category, sku.bin];
      if (!fields.some((field) => String(field ?? '').toLowerCase().includes(search))) continue;
    }

    const item = enrichSku(sku);
    if (!status || item.status === status) items.push(item);
  }

  if (sortBy) {
    const direction = sortOrder === 'desc' ? -1 : 1;
    items.sort((a, b) => {
      const comparison = sortBy === 'name'
        ? String(a.name ?? '').localeCompare(String(b.name ?? ''))
        : a[sortBy] - b[sortBy];
      return direction * comparison;
    });
  }
  return items;
}

function skuCode(skus, requestedId) {
  const used = new Set(skus.map((sku) => String(sku.id).trim().toUpperCase()));
  if (requestedId) {
    if (used.has(requestedId.toUpperCase())) {
      throw inventoryError(409, 'DUPLICATE_SKU', 'SKU code already exists');
    }
    return requestedId;
  }

  // Probe the four-digit range from a random starting point, wrapping on collision.
  const start = Number(nextId('SKU').slice(4));
  for (let offset = 0; offset < 9000; offset++) {
    const id = `SKU-${1000 + ((start - 1000 + offset) % 9000)}`;
    if (!used.has(id)) return id;
  }
  throw new Error('No available SKU codes');
}

export function createSku(payload, actor) {
  const input = validateSkuPayload(payload);
  const db = getDb();
  const zoneId = input.zoneId ?? 'Z-C';
  if (!db.zones.some((zone) => zone.id === zoneId)) {
    throw inventoryError(400, 'VALIDATION_ERROR', 'Unknown zoneId');
  }

  const sku = {
    id: skuCode(db.skus, input.id),
    name: input.name,
    category: input.category,
    zoneId,
    bin: input.bin ?? `${zoneId.replace(/^Z-/, '')}-01-01`,
    onHand: input.onHand ?? 0,
    reserved: input.reserved ?? 0,
    reorderPoint: input.reorderPoint ?? 25,
    maxCapacity: input.maxCapacity ?? 250,
    unitCost: input.unitCost ?? 10,
    abcClass: input.abcClass ?? 'B',
    daysSinceLastMove: 0,
    velocity30d: input.velocity30d ?? 10,
    createdAt: new Date().toISOString()
  };
  const result = enrichSku(sku);
  const detail = `Added ${sku.id} (${sku.name}) in ${zoneId}, on hand: ${sku.onHand}`;
  saveWithAudit(db, [sku, ...db.skus], 'SKU_CREATED', detail, actor);
  return result;
}

function saveWithAudit(db, skus, action, detail, actor) {
  const previousSkus = db.skus;
  const previousLogs = db.auditLogs;
  // appendAudit saves the entire store. Stage both arrays for one write and rollback.
  db.auditLogs = previousLogs.slice();
  try {
    db.skus = skus;
    appendAudit('inventory', action, actor == null ? detail : `${detail} by ${actor}`);
  } catch (err) {
    db.skus = previousSkus;
    db.auditLogs = previousLogs;
    throw err;
  }
}

export function adjustStock(skuId, payload, actor) {
  const db = getDb();
  const index = db.skus.findIndex((sku) => sku.id === skuId);
  if (index < 0) {
    throw inventoryError(404, 'SKU_NOT_FOUND', `SKU ${skuId} not found`);
  }
  const { delta, reason } = validateStockAdjustment(payload);
  const sku = db.skus[index];
  const previous = sku.onHand;
  if (!Number.isFinite(previous) || previous < 0) {
    throw new Error('Invalid stored stock quantity');
  }
  const onHand = Math.max(0, previous + delta);
  if (onHand > Number.MAX_SAFE_INTEGER || (previous > 0 && onHand === previous)) {
    throw inventoryError(400, 'INVALID_DELTA', 'Adjustment exceeds supported stock precision');
  }
  const applied = onHand - previous;
  const operation = delta > 0 ? 'stock-in' : 'stock-out';
  const updated = {
    ...sku,
    onHand,
    daysSinceLastMove: applied === 0 ? sku.daysSinceLastMove : 0,
    updatedAt: new Date().toISOString()
  };
  const result = enrichSku(updated);
  const skus = db.skus.slice();
  skus[index] = updated;
  const detail = `${sku.id} ${operation}: ${previous} -> ${onHand} on hand, ` +
    `requested delta: ${delta}, applied delta: ${applied}, reason: ${reason}`;
  saveWithAudit(db, skus, 'STOCK_ADJUSTED', detail, actor);
  return result;
}

export function getAlerts() {
  const db = getDb();
  const enriched = db.skus.map(enrichSku);
  const alerts = [];

  for (const s of enriched) {
    if (s.status === 'critical') {
      alerts.push({
        id: `ALT-CRIT-${s.id}`,
        severity: 'critical',
        type: 'low_stock',
        skuId: s.id,
        title: `Critical stock: ${s.name}`,
        message: `${s.onHand} units left (reorder point: ${s.reorderPoint}). Suggested order: ${Math.max(s.reorderPoint * 2 - s.onHand, 10)} units.`
      });
    } else if (s.status === 'low') {
      alerts.push({
        id: `ALT-LOW-${s.id}`,
        severity: 'warning',
        type: 'low_stock',
        skuId: s.id,
        title: `Low stock: ${s.name}`,
        message: `${s.onHand} units remaining (reorder point: ${s.reorderPoint}). ${s.daysOfSupply} days of supply left.`
      });
    } else if (s.status === 'dead') {
      alerts.push({
        id: `ALT-DEAD-${s.id}`,
        severity: 'info',
        type: 'dead_stock',
        skuId: s.id,
        title: `Slow / dead stock: ${s.name}`,
        message: `No movement for ${s.daysSinceLastMove} days (${s.onHand} units valued at $${s.stockValue}).`
      });
    }
  }

  for (const b of db.batches) {
    if (b.status === 'expiring_soon' || b.status === 'quarantined') {
      alerts.push({
        id: `ALT-BAT-${b.id}`,
        severity: b.status === 'quarantined' ? 'warning' : 'critical',
        type: 'batch',
        skuId: b.skuId,
        title: b.status === 'quarantined' ? `Quarantined lot: ${b.id}` : `Expiring soon: ${b.id}`,
        message: `${b.quantity} units at bin ${b.bin} (expiry: ${b.expiryDate}).`
      });
    }
  }

  const rank = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

const batchStatuses = ['active', 'expired', 'expiring_soon', 'quarantined'];

function batchStatus(status, days) {
  if (status === 'quarantined') return status;
  if (days === null) return status || 'active';
  if (days < 0) return 'expired';
  // Match the inclusive 30-day window private to alerts.js.
  return days <= 30 ? 'expiring_soon' : 'active';
}

export function listBatches(query = {}) {
  const search = queryText(query, 'search').toLowerCase();
  const status = queryText(query, 'status', batchStatuses);
  const skuId = queryText(query, 'skuId').toUpperCase();
  const zoneId = queryText(query, 'zoneId').toUpperCase();
  queryText(query, 'sortBy', ['expiryDate']);
  const direction = queryText(query, 'sortOrder', ['asc', 'desc']) === 'desc' ? -1 : 1;
  const { skus, batches, zones } = getDb();
  if (zoneId && !zones.some((zone) => zone.id === zoneId)) {
    throw inventoryError(400, 'VALIDATION_ERROR', 'Unknown zoneId');
  }

  const byId = new Map(skus.map((sku) => [sku.id, sku]));
  const now = new Date();
  const items = [];
  for (const batch of batches) {
    if (skuId && batch.skuId?.toUpperCase() !== skuId) continue;
    const sku = byId.get(batch.skuId);
    const zone = batch.zoneId ?? sku?.zoneId ?? null;
    if (zoneId && zone !== zoneId) continue;
    const skuName = sku?.name || batch.skuName || batch.skuId || 'Unknown SKU';
    const batchNumber = batch.batchNumber || batch.lotNumber || batch.id;
    if (search && ![skuName, batchNumber, batch.id].some((value) =>
      String(value ?? '').toLowerCase().includes(search)
    )) continue;

    const daysUntilExpiry = calculateDaysUntilExpiry(batch.expiryDate, now);
    const currentStatus = batchStatus(batch.status, daysUntilExpiry);
    if (status && currentStatus !== status) continue;
    const cost = batch.unitCost ?? sku?.unitCost;
    items.push({
      ...batch,
      batchNumber,
      skuName,
      zoneId: zone,
      expiryDate: batch.expiryDate ?? null,
      daysUntilExpiry,
      status: currentStatus,
      stockValue: cost == null ? null : calculateStockValue(batch.quantity, cost)
    });
  }

  return items.sort((a, b) => {
    // Undated lots stay last in both directions.
    if (a.daysUntilExpiry === null) return b.daysUntilExpiry === null ? 0 : 1;
    if (b.daysUntilExpiry === null) return -1;
    return direction * (a.daysUntilExpiry - b.daysUntilExpiry);
  });
}

function summaryUnits(value) {
  const units = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(units) && units > 0 ? units : 0;
}

function emptySummary(abcClass) {
  return {
    abcClass, skuCount: 0, totalUnits: 0, totalAvailable: 0, totalReserved: 0,
    totalValue: 0, lowStockCount: 0, criticalStockCount: 0
  };
}

function percentage(part, total) {
  return total ? Number(((part / total) * 100).toFixed(2)) : 0;
}

export function getAbcSummary(query = {}) {
  const zoneId = queryText(query, 'zoneId').toUpperCase();
  const { skus, zones } = getDb();
  if (zoneId && !zones.some((zone) => zone.id === zoneId)) {
    throw inventoryError(400, 'VALIDATION_ERROR', 'Unknown zoneId');
  }

  const groups = new Map(['A', 'B', 'C'].map((key) => [key, emptySummary(key)]));
  const unclassified = emptySummary('Unclassified');
  let inventoryValue = 0;
  let skuCount = 0;
  for (const sku of skus) {
    if (zoneId && sku.zoneId !== zoneId) continue;
    const key = typeof sku.abcClass === 'string' ? sku.abcClass.trim().toUpperCase() : '';
    const group = groups.get(key) ?? unclassified;
    const onHand = summaryUnits(sku.onHand);
    const reserved = summaryUnits(sku.reserved);
    const value = calculateStockValue(onHand, sku.unitCost);
    const status = classifyStock(onHand, sku.reorderPoint, sku.daysSinceLastMove);

    group.skuCount++;
    group.totalUnits += onHand;
    group.totalReserved += reserved;
    group.totalAvailable += calculateAvailable(onHand, reserved);
    group.totalValue += value;
    if (status === 'low') group.lowStockCount++;
    if (status === 'critical') group.criticalStockCount++;
    inventoryValue += value;
    skuCount++;
  }

  const rows = [...groups.values()];
  if (unclassified.skuCount) rows.push(unclassified);
  return rows.map((row) => ({
    ...row,
    valuePercentage: percentage(row.totalValue, inventoryValue),
    skuPercentage: percentage(row.skuCount, skuCount),
    averageValuePerSku: row.skuCount ? Number((row.totalValue / row.skuCount).toFixed(2)) : 0
  }));
}
