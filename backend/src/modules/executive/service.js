import { getDb, appendAudit } from '../../db/store.js';

export function getExecutiveSummary() {
  const db = getDb();
  const totalCapacity = db.zones.reduce((sum, z) => sum + z.capacity, 0);
  const totalUsed = db.zones.reduce((sum, z) => sum + z.used, 0);
  const utilizationPct = totalCapacity ? Number(((totalUsed / totalCapacity) * 100).toFixed(1)) : 0;

  const totalInventoryValue = db.skus.reduce((sum, s) => sum + s.onHand * s.unitCost, 0);
  const totalOnHandUnits = db.skus.reduce((sum, s) => sum + s.onHand, 0);
  const totalReservedUnits = db.skus.reduce((sum, s) => sum + s.reserved, 0);
  const lowStockCount = db.skus.filter((s) => s.onHand <= s.reorderPoint).length;
  const deadStockCount = db.skus.filter((s) => s.daysSinceLastMove >= 60).length;

  const openPOs = db.purchaseOrders.filter((p) => p.status !== 'completed').length;
  const activeOrders = db.salesOrders.filter((o) => o.status !== 'shipped').length;
  const shippedOrders = db.salesOrders.filter((o) => o.status === 'shipped').length;
  const exceptionOrders = db.salesOrders.filter((o) => o.status === 'exception').length;

  const latest = db.kpiHistory[db.kpiHistory.length - 1] || {};
  const previous = db.kpiHistory[db.kpiHistory.length - 2] || latest;

  return {
    kpis: {
      totalInventoryValue: Math.round(totalInventoryValue),
      totalOnHandUnits,
      totalReservedUnits,
      utilizationPct,
      fillRatePct: latest.fillRate ?? 96.4,
      fillRateDelta: Number(((latest.fillRate ?? 96.4) - (previous.fillRate ?? 96.1)).toFixed(1)),
      onTimeShipPct: latest.onTimeShip ?? 95.2,
      onTimeShipDelta: Number(((latest.onTimeShip ?? 95.2) - (previous.onTimeShip ?? 95.0)).toFixed(1)),
      inventoryAccuracyPct: latest.accuracy ?? 98.9,
      lowStockCount,
      deadStockCount,
      openPOs,
      activeOrders,
      shippedOrders,
      exceptionOrders
    },
    generatedAt: new Date().toISOString()
  };
}

export function getKpiTrends(days = 14) {
  const db = getDb();
  const safeDays = Math.max(3, Math.min(Number(days) || 14, db.kpiHistory.length));
  return db.kpiHistory.slice(-safeDays);
}

export function getZoneMetrics() {
  const db = getDb();
  return db.zones.map((zone) => {
    const zoneSkus = db.skus.filter((s) => s.zoneId === zone.id);
    const value = zoneSkus.reduce((sum, s) => sum + s.onHand * s.unitCost, 0);
    const utilizationPct = zone.capacity ? Number(((zone.used / zone.capacity) * 100).toFixed(1)) : 0;
    return {
      ...zone,
      skuCount: zoneSkus.length,
      stockValue: Math.round(value),
      utilizationPct
    };
  });
}

export function getRecentActivity(limit = 15) {
  const db = getDb();
  return db.auditLogs.slice(0, Math.min(Number(limit) || 15, 50));
}

export function generateExecutiveCsv() {
  const { kpis } = getExecutiveSummary();
  const rows = [
    ['Metric', 'Value'],
    ['Total Inventory Value ($)', kpis.totalInventoryValue],
    ['Total On-Hand Units', kpis.totalOnHandUnits],
    ['Total Reserved Units', kpis.totalReservedUnits],
    ['Warehouse Utilization (%)', kpis.utilizationPct],
    ['Order Fill Rate (%)', kpis.fillRatePct],
    ['On-Time Shipping (%)', kpis.onTimeShipPct],
    ['Inventory Accuracy (%)', kpis.inventoryAccuracyPct],
    ['Low Stock SKUs', kpis.lowStockCount],
    ['Dead Stock SKUs (60d+)', kpis.deadStockCount],
    ['Open Purchase Orders', kpis.openPOs],
    ['Active Sales Orders', kpis.activeOrders],
    ['Order Exceptions', kpis.exceptionOrders]
  ];
  appendAudit('executive', 'REPORT_EXPORT', 'Executive KPI summary exported as CSV');
  return rows.map((r) => r.join(',')).join('\n');
}
