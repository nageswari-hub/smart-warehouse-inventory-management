const CLASS_FREQUENCY_DAYS = { A: 30, B: 60, C: 90 };
const Z_SCORE_BY_SERVICE_LEVEL = {
  0.9: 1.28,
  0.95: 1.65,
  0.98: 2.05,
  0.99: 2.33
};

export function calculateSafetyStock(dailyDemand, leadTimeDays = 7, demandStdDev = null, serviceLevel = 0.95) {
  const avg = Math.max(0, Number(dailyDemand) || 0);
  const lead = Math.max(1, Number(leadTimeDays) || 7);
  const std = demandStdDev === null ? avg * 0.25 : Math.max(0, Number(demandStdDev) || 0);
  const z = Z_SCORE_BY_SERVICE_LEVEL[serviceLevel] || 1.65;
  return Math.ceil(z * std * Math.sqrt(lead));
}

export function calculateEOQ(annualDemand, orderCost = 65, holdingCostRate = 0.2, unitCost = 20) {
  const demand = Math.max(0, Number(annualDemand) || 0);
  const cost = Math.max(0.01, Number(unitCost) || 20);
  const holdingCost = Math.max(0.1, cost * holdingCostRate);
  if (demand === 0) return 0;
  return Math.max(1, Math.round(Math.sqrt((2 * demand * orderCost) / holdingCost)));
}

export function computeCountVariance(sku, physicalCount) {
  const book = Math.max(0, Number(sku?.onHand) || 0);
  const physical = Math.max(0, Number(physicalCount) || 0);
  const unitCost = Math.max(0, Number(sku?.unitCost) || 0);
  const unitDiff = physical - book;
  const variancePct = book === 0 ? (physical === 0 ? 0 : 100) : Number(((unitDiff / book) * 100).toFixed(2));
  const financialImpact = Number((unitDiff * unitCost).toFixed(2));
  let status = 'exact';
  if (Math.abs(variancePct) > 5 || Math.abs(financialImpact) >= 500) status = 'investigate';
  else if (unitDiff !== 0) status = 'minor_variance';
  return {
    skuId: sku.id,
    skuName: sku.name,
    bookQty: book,
    physicalQty: physical,
    unitDiff,
    variancePct,
    financialImpact,
    status
  };
}

export function buildCycleCountSchedule(skus = [], referenceDate = new Date()) {
  const ref = new Date(referenceDate);
  return skus
    .map((sku) => {
      const abc = CLASS_FREQUENCY_DAYS[sku.abcClass] ? sku.abcClass : 'C';
      const cadenceDays = CLASS_FREQUENCY_DAYS[abc];
      const daysSinceMove = Math.max(0, Number(sku.daysSinceLastMove) || 0);
      const daysUntilDue = Math.max(-30, cadenceDays - daysSinceMove);
      const dueDate = new Date(ref);
      dueDate.setDate(dueDate.getDate() + daysUntilDue);
      let priority = 'normal';
      if (abc === 'A' || daysUntilDue <= 5) priority = 'urgent';
      else if (daysUntilDue <= 20) priority = 'high';
      return {
        skuId: sku.id,
        skuName: sku.name,
        zoneId: sku.zoneId,
        bin: sku.bin,
        abcClass: abc,
        bookQty: sku.onHand,
        cadenceDays,
        daysUntilDue,
        dueDate: dueDate.toISOString().slice(0, 10),
        priority
      };
    })
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}

export function buildReorderRecommendations(skus = [], leadTimeDays = 7) {
  return skus
    .map((sku) => {
      const dailyDemand = (Number(sku.velocity30d) || 0) / 30;
      const annualDemand = dailyDemand * 365;
      const safetyStock = calculateSafetyStock(dailyDemand, leadTimeDays, null, 0.95);
      const suggestedReorderPoint = Math.ceil(dailyDemand * leadTimeDays + safetyStock);
      const eoq = calculateEOQ(annualDemand, 65, 0.2, sku.unitCost);
      const available = Math.max(0, (Number(sku.onHand) || 0) - (Number(sku.reserved) || 0));
      const needsOrder = available <= suggestedReorderPoint;
      const recommendedQty = needsOrder ? Math.max(eoq, suggestedReorderPoint * 2 - available) : 0;
      return {
        skuId: sku.id,
        skuName: sku.name,
        available,
        currentReorderPoint: sku.reorderPoint,
        suggestedReorderPoint,
        safetyStock,
        eoq,
        needsOrder,
        recommendedQty,
        estimatedSpend: Math.round(recommendedQty * (Number(sku.unitCost) || 0))
      };
    })
    .sort((a, b) => Number(b.needsOrder) - Number(a.needsOrder) || b.estimatedSpend - a.estimatedSpend);
}

export function summarizeShrinkage(variances = []) {
  const exact = variances.filter((v) => v.status === 'exact').length;
  const minor = variances.filter((v) => v.status === 'minor_variance').length;
  const investigate = variances.filter((v) => v.status === 'investigate').length;
  const netUnits = variances.reduce((sum, v) => sum + v.unitDiff, 0);
  const netValue = Number(variances.reduce((sum, v) => sum + v.financialImpact, 0).toFixed(2));
  const accuracyPct = variances.length > 0
    ? Number(((exact / variances.length) * 100).toFixed(1))
    : 100;
  return { totalCounted: variances.length, exact, minor, investigate, netUnits, netValue, accuracyPct };
}
