import { getDb, saveDb, nextId, appendAudit } from '../../db/store.js';
import { enrichSku } from './enrichment.js';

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

export function createSku(payload) {
  const db = getDb();
  if (!payload?.name || !payload?.category) {
    throw inventoryError(400, 'VALIDATION_ERROR', 'SKU name and category are required');
  }
  const newSku = {
    id: payload.id || nextId('SKU'),
    name: String(payload.name).trim(),
    category: String(payload.category).trim(),
    zoneId: payload.zoneId || 'Z-C',
    bin: payload.bin || 'C-01-01',
    onHand: Math.max(0, Number(payload.onHand) || 0),
    reserved: Math.max(0, Number(payload.reserved) || 0),
    reorderPoint: Math.max(1, Number(payload.reorderPoint) || 25),
    maxCapacity: Math.max(10, Number(payload.maxCapacity) || 250),
    unitCost: Math.max(0, Number(payload.unitCost) || 10),
    abcClass: ['A', 'B', 'C'].includes(payload.abcClass) ? payload.abcClass : 'B',
    daysSinceLastMove: 0,
    velocity30d: Math.max(0, Number(payload.velocity30d) || 10)
  };
  db.skus.unshift(newSku);
  saveDb(db);
  appendAudit('inventory', 'SKU_CREATED', `Added ${newSku.id} (${newSku.name}) in ${newSku.zoneId}`);
  return enrichSku(newSku);
}

export function adjustStock(skuId, { delta, reason = 'Manual adjustment' } = {}) {
  const db = getDb();
  const sku = db.skus.find((s) => s.id === skuId);
  if (!sku) {
    throw inventoryError(404, 'SKU_NOT_FOUND', `SKU ${skuId} not found`);
  }
  const amount = Number(delta);
  if (!Number.isFinite(amount) || amount === 0) {
    throw inventoryError(400, 'INVALID_DELTA', 'Adjustment delta must be a non-zero number');
  }
  sku.onHand = Math.max(0, sku.onHand + amount);
  sku.daysSinceLastMove = 0;
  saveDb(db);
  appendAudit(
    'inventory',
    'STOCK_ADJUSTED',
    `${sku.id} adjusted by ${amount > 0 ? '+' : ''}${amount} (${reason}) -> ${sku.onHand} on hand`
  );
  return enrichSku(sku);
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

export function listBatches() {
  const db = getDb();
  return db.batches.map((b) => {
    const sku = db.skus.find((s) => s.id === b.skuId);
    return { ...b, skuName: sku?.name || b.skuId };
  });
}

export function getAbcSummary() {
  const enriched = listSkus();
  return ['A', 'B', 'C'].map((cls) => {
    const group = enriched.filter((s) => s.abcClass === cls);
    return {
      abcClass: cls,
      skuCount: group.length,
      totalUnits: group.reduce((sum, s) => sum + s.onHand, 0),
      totalValue: group.reduce((sum, s) => sum + s.stockValue, 0)
    };
  });
}
