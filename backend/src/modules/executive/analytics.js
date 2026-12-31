export function calcUtilizationPct(used, capacity) {
  const cap = Number(capacity) || 0;
  if (cap <= 0) return 0;
  return Number((((Number(used) || 0) / cap) * 100).toFixed(1));
}

export function calcInventoryValue(skus = []) {
  return Math.round(
    skus.reduce((sum, s) => sum + (Number(s.onHand) || 0) * (Number(s.unitCost) || 0), 0)
  );
}

export function calcDelta(current, previous, decimals = 1) {
  const cur = Number(current) || 0;
  const prev = Number(previous) || 0;
  return Number((cur - prev).toFixed(decimals));
}

export function sumField(items = [], field) {
  return items.reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
}
