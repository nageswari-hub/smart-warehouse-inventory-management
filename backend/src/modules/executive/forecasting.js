export function linearRegression(values = []) {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0, rSquared: 0 };
  if (n === 1) return { slope: 0, intercept: Number(values[0]) || 0, rSquared: 1 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i += 1) {
    const y = Number(values[i]) || 0;
    sumX += i;
    sumY += y;
    sumXY += i * y;
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i += 1) {
    const y = Number(values[i]) || 0;
    const pred = slope * i + intercept;
    ssTot += (y - meanY) ** 2;
    ssRes += (y - pred) ** 2;
  }
  const rSquared = ssTot === 0 ? 1 : Number(Math.max(0, 1 - ssRes / ssTot).toFixed(3));
  return {
    slope: Number(slope.toFixed(3)),
    intercept: Number(intercept.toFixed(3)),
    rSquared
  };
}

export function forecastSeries(history = [], field, horizonDays = 7) {
  const values = history.map((row) => Number(row[field]) || 0);
  const { slope, intercept, rSquared } = linearRegression(values);
  const startIdx = values.length;
  const forecast = [];
  for (let step = 1; step <= horizonDays; step += 1) {
    const projected = Math.max(0, slope * (startIdx + step - 1) + intercept);
    forecast.push({
      dayOffset: step,
      label: `+${step}d`,
      projected: Number(projected.toFixed(1)),
      lowerBound: Number(Math.max(0, projected * 0.94).toFixed(1)),
      upperBound: Number((projected * 1.06).toFixed(1))
    });
  }
  return { field, slope, rSquared, points: forecast };
}

export function detectAnomalies(history = [], field, zThreshold = 1.65) {
  const values = history.map((row) => Number(row[field]) || 0);
  if (values.length < 4) return [];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev === 0) return [];
  const anomalies = [];
  history.forEach((row, idx) => {
    const value = Number(row[field]) || 0;
    const zScore = (value - mean) / stdDev;
    if (Math.abs(zScore) >= zThreshold) {
      anomalies.push({
        date: row.date || `D-${history.length - idx}`,
        field,
        value,
        mean: Number(mean.toFixed(2)),
        zScore: Number(zScore.toFixed(2)),
        direction: zScore > 0 ? 'spike' : 'drop',
        severity: Math.abs(zScore) >= 2.2 ? 'critical' : 'warning'
      });
    }
  });
  return anomalies;
}

export function estimateZoneDaysToFull(zones = [], avgDailyNetInflow = 25) {
  const inflow = Number(avgDailyNetInflow);
  return zones.map((zone) => {
    const capacity = Math.max(0, Number(zone.capacity) || 0);
    const used = Math.max(0, Number(zone.used) || 0);
    const remaining = Math.max(0, capacity - used);
    const utilizationPct = capacity > 0 ? Number(((used / capacity) * 100).toFixed(1)) : 0;
    const zoneShare = Math.max(0.1, capacity / 14500);
    const zoneInflow = inflow * zoneShare;
    const daysToFull = zoneInflow > 0 ? Math.round(remaining / zoneInflow) : null;
    let risk = 'low';
    if (utilizationPct >= 88 || (daysToFull !== null && daysToFull <= 14)) risk = 'critical';
    else if (utilizationPct >= 75 || (daysToFull !== null && daysToFull <= 35)) risk = 'warning';
    return {
      id: zone.id,
      name: zone.name,
      remaining,
      utilizationPct,
      projectedDailyInflow: Number(zoneInflow.toFixed(1)),
      daysToFull,
      risk
    };
  });
}

export function computeExecutiveHealthScore(kpis = {}) {
  const fillRate = Number(kpis.fillRatePct) || 0;
  const onTime = Number(kpis.onTimeShipPct) || 0;
  const accuracy = Number(kpis.inventoryAccuracyPct) || 0;
  const utilization = Number(kpis.utilizationPct) || 0;
  const exceptions = Number(kpis.exceptionOrders) || 0;
  const lowStock = Number(kpis.lowStockCount) || 0;
  const utilScore = utilization >= 65 && utilization <= 85 ? 100 : Math.max(40, 100 - Math.abs(utilization - 75) * 2.2);
  const penalty = Math.min(25, exceptions * 4 + lowStock * 1.5);
  const raw = fillRate * 0.3 + onTime * 0.25 + accuracy * 0.25 + utilScore * 0.2 - penalty;
  const score = Number(Math.max(0, Math.min(100, raw)).toFixed(1));
  let grade = 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';
  return {
    score,
    grade,
    breakdown: {
      fillRateWeighted: Number((fillRate * 0.3).toFixed(1)),
      onTimeWeighted: Number((onTime * 0.25).toFixed(1)),
      accuracyWeighted: Number((accuracy * 0.25).toFixed(1)),
      utilizationWeighted: Number((utilScore * 0.2).toFixed(1)),
      operationalPenalty: Number(penalty.toFixed(1))
    }
  };
}

export function buildExecutiveForecastReport(kpis, trends = [], zones = []) {
  const inboundForecast = forecastSeries(trends, 'inboundUnits', 7);
  const outboundForecast = forecastSeries(trends, 'outboundUnits', 7);
  const avgNetInflow = inboundForecast.points.reduce((sum, p, i) => {
    const out = outboundForecast.points[i]?.projected ?? 0;
    return sum + (p.projected - out);
  }, 0) / Math.max(1, inboundForecast.points.length);
  const anomalies = [
    ...detectAnomalies(trends, 'fillRate'),
    ...detectAnomalies(trends, 'onTimeShip'),
    ...detectAnomalies(trends, 'inboundUnits'),
    ...detectAnomalies(trends, 'outboundUnits')
  ];
  return {
    health: computeExecutiveHealthScore(kpis),
    inboundForecast,
    outboundForecast,
    zoneProjections: estimateZoneDaysToFull(zones, Math.max(8, avgNetInflow)),
    anomalies,
    generatedAt: new Date().toISOString()
  };
}
