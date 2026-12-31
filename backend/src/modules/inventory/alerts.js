import { calculateAvailable, classifyStock, calculateDaysOfSupply } from './enrichment.js';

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
