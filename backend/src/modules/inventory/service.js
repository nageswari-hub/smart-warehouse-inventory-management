import { getDb, saveDb, nextId, appendAudit } from '../../db/store.js';

function enrichSku(sku) {
  const available = Math.max(0, sku.onHand - sku.reserved);
  const daysOfSupply = sku.velocity30d > 0 ? Number(((available / sku.velocity30d) * 30).toFixed(1)) : 999;
  let status = 'healthy';
  if (sku.onHand <= Math.floor(sku.reorderPoint * 0.5)) status = 'critical';
  else if (sku.onHand <= sku.reorderPoint) status = 'low';
  else if (sku.daysSinceLastMove >= 60) status = 'dead';

  return {
    ...sku,
    available,
    daysOfSupply,
    stockValue: Math.round(sku.onHand * sku.unitCost),
    status
  };
}

export function listSkus({ search = '', zoneId = '', abcClass = '', status = '' } = {}) {
  const db = getDb();
  let items = db.skus.map(enrichSku);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.bin.toLowerCase().includes(q)
    );
  }
  if (zoneId) items = items.filter((s) => s.zoneId === zoneId);
  if (abcClass) items = items.filter((s) => s.abcClass === abcClass);
  if (status) items = items.filter((s) => s.status === status);
  return items;
}

export function createSku(payload) {
  const db = getDb();
  if (!payload?.name || !payload?.category) {
    const err = new Error('SKU name and category are required');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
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
    const err = new Error(`SKU ${skuId} not found`);
    err.status = 404;
    err.code = 'SKU_NOT_FOUND';
    throw err;
  }
  const amount = Number(delta);
  if (!Number.isFinite(amount) || amount === 0) {
    const err = new Error('Adjustment delta must be a non-zero number');
    err.status = 400;
    err.code = 'INVALID_DELTA';
    throw err;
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
