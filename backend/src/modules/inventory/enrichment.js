function nonNegative(value) {
  const number = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function calculateAvailable(onHand, reserved) {
  return Math.max(0, nonNegative(onHand) - nonNegative(reserved));
}

export function calculateDaysOfSupply(available, velocity30d) {
  const demand = nonNegative(velocity30d);
  // The inventory service uses 999 for no demand and rounds to tenths of a day.
  if (!demand) return 999;
  const days = (nonNegative(available) / demand) * 30;
  return Number.isFinite(days) ? Number(days.toFixed(1)) : 999;
}

export function classifyStock(onHand, reorderPoint, daysSinceLastMove) {
  const quantity = nonNegative(onHand);
  const threshold = nonNegative(reorderPoint);
  // Existing alerts prioritize stock shortages over inactivity.
  if (quantity <= Math.floor(threshold / 2)) return 'critical';
  if (quantity <= threshold) return 'low';
  if (nonNegative(daysSinceLastMove) >= 60) return 'dead';
  return 'healthy';
}

export function calculateStockValue(onHand, unitCost) {
  return nonNegative(Math.round(nonNegative(onHand) * nonNegative(unitCost)));
}

export function enrichSku(sku) {
  const { onHand, reserved, velocity30d, unitCost, reorderPoint, daysSinceLastMove } = sku ?? {};
  const available = calculateAvailable(onHand, reserved);
  const status = classifyStock(onHand, reorderPoint, daysSinceLastMove);

  return {
    ...sku,
    available,
    daysOfSupply: calculateDaysOfSupply(available, velocity30d),
    stockValue: calculateStockValue(onHand, unitCost),
    status,
    // At the reorder point, replenishment is due but the gap is still zero.
    needsReorder: status === 'critical' || status === 'low',
    shortage: Math.max(0, nonNegative(reorderPoint) - nonNegative(onHand))
  };
}

export function enrichSkus(skus) {
  return Array.isArray(skus) ? skus.map(enrichSku) : [];
}
