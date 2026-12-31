const PRIORITY_WEIGHT = { urgent: 3, high: 2, normal: 1 };

const CARTON_CATALOG = [
  { code: 'BOX-S', label: 'Small Mailer (12×9×4")', maxUnits: 12, cost: 1.2 },
  { code: 'BOX-M', label: 'Standard Carton (18×14×10")', maxUnits: 35, cost: 2.4 },
  { code: 'BOX-L', label: 'Master Case (24×20×16")', maxUnits: 80, cost: 4.1 },
  { code: 'PALLET', label: 'Full Pallet Wrap (48×40")', maxUnits: Infinity, cost: 14.5 }
];

export function recommendCarton(quantity) {
  const qty = Math.max(1, Number(quantity) || 1);
  return CARTON_CATALOG.find((c) => qty <= c.maxUnits) || CARTON_CATALOG[CARTON_CATALOG.length - 1];
}

export function computeSlaRiskScore(order, nowMs = Date.now()) {
  if (order.status === 'shipped') return { score: 0, band: 'fulfilled', hoursLeft: 0 };
  if (order.status === 'exception') return { score: 100, band: 'critical', hoursLeft: 0 };
  const cutoffMs = Date.parse(order.slaCutoff);
  const hoursLeft = Number.isFinite(cutoffMs) ? (cutoffMs - nowMs) / 3600000 : 12;
  const weight = PRIORITY_WEIGHT[order.priority] || 1;
  let base = 15;
  if (hoursLeft <= 1) base = 85;
  else if (hoursLeft <= 3) base = 65;
  else if (hoursLeft <= 6) base = 40;
  const score = Math.min(100, Math.round(base + weight * 5));
  let band = 'low';
  if (score >= 80) band = 'critical';
  else if (score >= 55) band = 'high';
  else if (score >= 35) band = 'medium';
  return { score, band, hoursLeft: Number(hoursLeft.toFixed(1)) };
}

export function buildPickWaves(orders = [], maxWaveOrders = 4, pickRatePerHour = 80) {
  const eligible = orders
    .filter((o) => ['pending', 'picking'].includes(o.status))
    .map((o) => ({
      ...o,
      slaRisk: computeSlaRiskScore(o),
      carton: recommendCarton(o.qty || o.itemsCount)
    }))
    .sort((a, b) => b.slaRisk.score - a.slaRisk.score);

  const waves = [];
  for (let i = 0; i < eligible.length; i += Math.max(1, maxWaveOrders)) {
    const chunk = eligible.slice(i, i + Math.max(1, maxWaveOrders));
    const totalUnits = chunk.reduce((sum, o) => sum + (Number(o.qty || o.itemsCount) || 0), 0);
    const totalValue = chunk.reduce((sum, o) => sum + (Number(o.value) || 0), 0);
    const estMinutes = Math.max(8, Math.round((totalUnits / Math.max(1, pickRatePerHour)) * 60));
    const estPackagingCost = Number(chunk.reduce((sum, o) => sum + o.carton.cost, 0).toFixed(2));
    waves.push({
      waveId: `WAVE-${String(waves.length + 1).padStart(2, '0')}`,
      orderCount: chunk.length,
      totalUnits,
      totalValue: Math.round(totalValue),
      estMinutes,
      estPackagingCost,
      highestRisk: chunk[0]?.slaRisk.band || 'low',
      orders: chunk.map((o) => ({
        id: o.id,
        customer: o.customer,
        carrier: o.carrier,
        qty: o.qty || o.itemsCount,
        priority: o.priority,
        cartonCode: o.carton.code,
        slaBand: o.slaRisk.band,
        slaScore: o.slaRisk.score
      }))
    });
  }
  return waves;
}

export function buildCarrierSlaSummary(orders = [], dispatches = []) {
  const carriers = new Map();
  for (const order of orders) {
    const name = order.carrier || 'Unassigned';
    if (!carriers.has(name)) {
      carriers.set(name, { carrier: name, totalOrders: 0, shipped: 0, exceptions: 0, staged: 0, inTransit: 0, delivered: 0 });
    }
    const row = carriers.get(name);
    row.totalOrders += 1;
    if (order.status === 'shipped') row.shipped += 1;
    if (order.status === 'exception') row.exceptions += 1;
  }
  for (const d of dispatches) {
    const name = d.carrier || 'Unassigned';
    if (!carriers.has(name)) {
      carriers.set(name, { carrier: name, totalOrders: 0, shipped: 0, exceptions: 0, staged: 0, inTransit: 0, delivered: 0 });
    }
    const row = carriers.get(name);
    if (d.status === 'staged') row.staged += 1;
    if (d.status === 'in_transit') row.inTransit += 1;
    if (d.status === 'delivered') row.delivered += 1;
  }
  return Array.from(carriers.values())
    .map((c) => {
      const completionPct = c.totalOrders > 0 ? Number(((c.shipped / c.totalOrders) * 100).toFixed(1)) : 0;
      return { ...c, completionPct };
    })
    .sort((a, b) => b.totalOrders - a.totalOrders);
}

export function estimateLaborRequirement(orders = [], unitsPerPickerHour = 55) {
  const active = orders.filter((o) => o.status !== 'shipped' && o.status !== 'exception');
  const totalUnits = active.reduce((sum, o) => sum + (Number(o.qty || o.itemsCount) || 0), 0);
  const pickerHours = Number((totalUnits / Math.max(1, unitsPerPickerHour)).toFixed(2));
  const recommendedPickers = Math.max(1, Math.ceil(pickerHours / 4));
  return {
    activeOrders: active.length,
    totalUnits,
    pickerHours,
    recommendedPickers
  };
}
