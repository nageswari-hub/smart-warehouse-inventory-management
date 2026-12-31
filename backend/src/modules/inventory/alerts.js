import { calculateAvailable, classifyStock, calculateDaysOfSupply, calculateStockValue } from './enrichment.js';

function quantity(value) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

// Capacity is a storage limit, not a replenishment target.
function reorderGap(sku, available) {
  const target = quantity(sku?.targetStock) ?? quantity(sku?.targetStockLevel)
    ?? quantity(sku?.reorderPoint) ?? 0;
  return Math.max(0, target - available);
}

export function calculateSuggestedReorderQuantity(sku) {
  const available = quantity(sku?.available) ?? calculateAvailable(sku?.onHand, sku?.reserved);
  return reorderGap(sku, available);
}

function compareAlerts(a, b) {
  if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
  return b.shortage - a.shortage || b.shortagePercentage - a.shortagePercentage
    || a.skuId.localeCompare(b.skuId);
}

export function generateStockAlerts(skus) {
  if (!Array.isArray(skus)) return [];
  const generatedAt = new Date().toISOString();
  const alerts = new Map();

  for (const sku of skus) {
    const skuId = typeof sku?.id === 'string' ? sku.id.trim() : '';
    const onHand = quantity(sku?.onHand);
    if (!skuId || onHand === undefined) continue;

    const reorderPoint = quantity(sku.reorderPoint) ?? 0;
    const available = calculateAvailable(onHand, sku.reserved);
    // Preserve the service's on-hand thresholds, escalating fully reserved stock.
    const status = available === 0 ? 'critical' : classifyStock(onHand, reorderPoint, sku.daysSinceLastMove);
    if (status !== 'critical' && status !== 'low') continue;

    const critical = status === 'critical';
    const shortage = Math.max(0, reorderPoint - available);
    const shortagePercentage = reorderPoint ? Number(((shortage / reorderPoint) * 100).toFixed(1)) : 0;
    const suggestedReorderQuantity = reorderGap(sku, available);
    const daysOfSupply = quantity(sku.velocity30d)
      ? calculateDaysOfSupply(available, sku.velocity30d)
      : null;
    const name = sku.name || skuId;
    const alert = {
      id: `ALT-${critical ? 'CRIT' : 'LOW'}-${skuId}`,
      severity: critical ? 'critical' : 'warning',
      type: 'low_stock',
      skuId,
      name,
      zoneId: sku.zoneId ?? null,
      abcClass: sku.abcClass ?? null,
      available,
      reorderPoint,
      shortage,
      shortagePercentage,
      suggestedReorderQuantity,
      daysOfSupply,
      generatedAt,
      title: `${critical ? 'Critical' : 'Low'} stock: ${name}`,
      message: `${available} units available (reorder point: ${reorderPoint}). ` +
        `Suggested order: ${suggestedReorderQuantity} units.` +
        (daysOfSupply === null ? '' : ` Estimated supply: ${daysOfSupply} days.`)
    };

    const key = skuId.toUpperCase();
    const existing = alerts.get(key);
    if (!existing || compareAlerts(alert, existing) < 0) alerts.set(key, alert);
  }
  return [...alerts.values()].sort(compareAlerts);
}

export function generateLowStockAlerts(skus) {
  return generateStockAlerts(skus).filter((alert) => alert.severity === 'warning');
}

export function generateCriticalStockAlerts(skus) {
  return generateStockAlerts(skus).filter((alert) => alert.severity === 'critical');
}

// Compare UTC calendar days. The store uses YYYY-MM-DD for batch expiry.
const DAY_MS = 86400000;
// No warehouse-specific window is configured. Include today through day 30.
const EXPIRY_WINDOW_DAYS = 30;

function utcDay(value) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? Math.floor(value.getTime() / DAY_MS) : null;
  }
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(text)) return null;
  const date = text.slice(0, 10);
  const time = Date.parse(text);
  // Date.parse normalizes some impossible dates, including February 30.
  if (!Number.isFinite(time) || new Date(date).toISOString().slice(0, 10) !== date) return null;
  return Math.floor(time / DAY_MS);
}

function daysFromToday(expiryDate, today) {
  const expiry = utcDay(expiryDate);
  return expiry === null || today === null ? null : expiry - today;
}

export function calculateDaysUntilExpiry(expiryDate, now = new Date()) {
  return daysFromToday(expiryDate, utcDay(now));
}

export function generateDeadStockAlerts(skus) {
  if (!Array.isArray(skus)) return [];
  const generatedAt = new Date().toISOString();
  const alerts = new Map();
  for (const sku of skus) {
    const skuId = typeof sku?.id === 'string' ? sku.id.trim() : '';
    const onHand = quantity(sku?.onHand);
    // Receiving, fulfillment and stock adjustments reset this stored movement counter.
    const inactiveDays = quantity(sku?.daysSinceLastMove);
    if (!skuId || !onHand || inactiveDays === undefined || inactiveDays < 60) continue;
    const key = skuId.toUpperCase();
    if (alerts.has(key)) continue;
    const name = sku.name || skuId;
    const stockValue = calculateStockValue(onHand, sku.unitCost);
    alerts.set(key, {
      id: `ALT-DEAD-${skuId}`,
      type: 'dead_stock',
      severity: 'info',
      skuId, name, onHand, inactiveDays, stockValue, generatedAt,
      title: `Dead stock: ${name}`,
      message: `No movement for ${inactiveDays} days. Review ${onHand} units worth $${stockValue} for transfer or clearance.`
    });
  }
  return [...alerts.values()];
}

function batchAlerts(batches, skus, { now, includeExpiry, includeQuarantine }) {
  if (!Array.isArray(batches) || !batches.length) return [];
  const today = includeExpiry ? utcDay(now) : null;
  const byId = new Map();
  if (Array.isArray(skus)) {
    for (const sku of skus) if (sku?.id) byId.set(sku.id, sku);
  }
  const generatedAt = new Date().toISOString();
  const alerts = new Map();
  for (const batch of batches) {
    const batchId = typeof batch?.id === 'string' ? batch.id.trim() : '';
    const units = quantity(batch?.quantity);
    if (!batchId || units === 0) continue;

    const days = includeExpiry ? daysFromToday(batch.expiryDate, today) : null;
    const expired = days !== null && days < 0;
    const soon = includeExpiry && !expired && (days === null
      ? batch.status === 'expiring_soon'
      : days <= EXPIRY_WINDOW_DAYS);
    const quarantined = includeQuarantine && batch.status === 'quarantined';
    if (!expired && !soon && !quarantined) continue;

    const sku = byId.get(batch.skuId);
    const skuName = sku?.name || batch.skuName || batch.skuId || 'Unknown SKU';
    const common = {
      batchId, skuId: batch.skuId, skuName, status: batch.status,
      quantity: units ?? null,
      expiryDate: batch.expiryDate ?? null,
      valueAtRisk: calculateStockValue(units, sku?.unitCost ?? batch.unitCost),
      generatedAt
    };
    const key = batchId.toUpperCase();
    if (expired || soon) {
      const timing = expired ? `Expired ${-days} days ago`
        : days === null ? 'Expiry date needs verification'
        : days === 0 ? 'Expires today' : `Expires in ${days} days`;
      const action = expired || quarantined ? 'Keep isolated and request review.' : 'Verify expiry and prioritize eligible stock.';
      const existing = alerts.get(key);
      if (!existing || (days !== null && days < (existing.daysUntilExpiry ?? Infinity))) {
        alerts.set(key, {
          ...common,
          id: `ALT-BAT-${batchId}`,
          type: expired ? 'expired' : 'expiring_soon',
          severity: 'critical',
          daysUntilExpiry: days,
          title: `${expired ? 'Expired' : 'Expiring soon'}: ${batchId} (${skuName})`,
          message: `${timing}. ${action}`
        });
      }
    }
    if (quarantined) {
      const reason = batch.quarantineReason || batch.reason || null;
      alerts.set('quarantine:' + key, {
        ...common,
        id: `ALT-QUAR-${batchId}`,
        type: 'quarantined',
        severity: 'warning',
        reason,
        title: `Quarantined lot: ${batchId} (${skuName})`,
        message: `Hold ${units ?? 'all'} units pending quality review.${reason ? ' Reason: ' + reason : ''}`
      });
    }
  }
  return [...alerts.values()];
}

export function generateBatchExpiryAlerts(batches, skus = [], now = new Date()) {
  return batchAlerts(batches, skus, { now, includeExpiry: true });
}

export function generateQuarantineAlerts(batches, skus = []) {
  return batchAlerts(batches, skus, { includeQuarantine: true });
}

// Keep generateStockAlerts stock-only for existing PR08 callers.
export function generateInventoryAlerts(skus, batches, now = new Date()) {
  const rank = { critical: 0, warning: 1, info: 2 };
  return [
    ...generateStockAlerts(skus),
    ...batchAlerts(batches, skus, { now, includeExpiry: true, includeQuarantine: true }),
    ...generateDeadStockAlerts(skus)
  ].sort((a, b) => rank[a.severity] - rank[b.severity]);
}
