import { getDb, appendAudit } from '../../db/store.js';
import {
  calcUtilizationPct,
  calcInventoryValue,
  calcDelta,
  sumField
} from './analytics.js';

export function getExecutiveSummary() {
  const db = getDb();
  const totalCapacity = sumField(db.zones, 'capacity');
  const totalUsed = sumField(db.zones, 'used');
  const utilizationPct = calcUtilizationPct(totalUsed, totalCapacity);

  const totalInventoryValue = calcInventoryValue(db.skus);
  const totalOnHandUnits = sumField(db.skus, 'onHand');
  const totalReservedUnits = sumField(db.skus, 'reserved');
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
      totalInventoryValue,
      totalOnHandUnits,
      totalReservedUnits,
      utilizationPct,
      fillRatePct: latest.fillRate ?? 96.4,
      fillRateDelta: calcDelta(latest.fillRate ?? 96.4, previous.fillRate ?? 96.1),
      onTimeShipPct: latest.onTimeShip ?? 95.2,
      onTimeShipDelta: calcDelta(latest.onTimeShip ?? 95.2, previous.onTimeShip ?? 95.0),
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
  const parsed = Number(days);
  const requested = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 14;
  const safeDays = Math.min(requested, 30, db.kpiHistory.length);
  return db.kpiHistory.slice(-safeDays);
}

export function getZoneMetrics() {
  const db = getDb();
  return db.zones.map((zone) => {
    const zoneSkus = db.skus.filter((s) => s.zoneId === zone.id);
    const stockValue = calcInventoryValue(zoneSkus);
    const utilizationPct = calcUtilizationPct(zone.used, zone.capacity);
    const isColdZone = zone.id === 'Z-B';
    const tempWarning = isColdZone ? zone.tempC > 6 : zone.tempC > 26;
    return {
      ...zone,
      skuCount: zoneSkus.length,
      stockValue,
      utilizationPct,
      tempWarning
    };
  });
}

export function getRecentActivity(limit = 15, moduleName = '') {
  const db = getDb();
  const safeLimit = Math.max(1, Math.min(Number(limit) || 15, 50));
  const filtered = moduleName
    ? db.auditLogs.filter((entry) => entry.module === moduleName)
    : db.auditLogs;
  return filtered.slice(0, safeLimit);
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
