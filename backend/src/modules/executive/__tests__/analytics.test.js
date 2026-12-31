import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcUtilizationPct,
  calcInventoryValue,
  calcDelta,
  sumField
} from '../analytics.js';
import { escapeCsvCell, buildExecutiveCsv } from '../export.js';

describe('executive analytics helpers', () => {
  it('computes utilization percentage safely', () => {
    assert.equal(calcUtilizationPct(75, 100), 75);
    assert.equal(calcUtilizationPct(50, 0), 0);
  });

  it('computes inventory value and sums fields', () => {
    const skus = [
      { onHand: 10, unitCost: 25 },
      { onHand: 4, unitCost: 100 }
    ];
    assert.equal(calcInventoryValue(skus), 650);
    assert.equal(sumField(skus, 'onHand'), 14);
  });

  it('computes rounded deltas', () => {
    assert.equal(calcDelta(96.45, 96.12), 0.3);
    assert.equal(calcDelta(94.0, 94.5), -0.5);
  });
});

describe('executive CSV export helpers', () => {
  it('escapes commas and quotes per RFC-4180', () => {
    assert.equal(escapeCsvCell('Zone A, "Main"'), '"Zone A, ""Main"""');
    assert.equal(escapeCsvCell('plain'), 'plain');
  });

  it('builds CSV header and KPI rows', () => {
    const csv = buildExecutiveCsv({
      totalInventoryValue: 12000,
      totalOnHandUnits: 500,
      totalReservedUnits: 50,
      utilizationPct: 72.5,
      fillRatePct: 96.4,
      onTimeShipPct: 95.2,
      inventoryAccuracyPct: 99.1,
      lowStockCount: 3,
      deadStockCount: 1,
      openPOs: 4,
      activeOrders: 6,
      exceptionOrders: 1
    });
    assert.ok(csv.startsWith('Metric,Value\r\n'));
    assert.ok(csv.includes('Total Inventory Value ($),12000'));
  });
});
