import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSafetyStock,
  calculateEOQ,
  computeCountVariance,
  buildCycleCountSchedule,
  buildReorderRecommendations,
  summarizeShrinkage
} from '../cycleCount.js';

describe('inventory cycle count & reorder optimizer', () => {
  it('calculates positive safety stock and EOQ', () => {
    assert.ok(calculateSafetyStock(10, 7) > 0);
    assert.ok(calculateEOQ(3650, 65, 0.2, 20) > 0);
    assert.equal(calculateEOQ(0), 0);
  });

  it('classifies exact, minor, and investigate variances', () => {
    const sku = { id: 'SKU-1', name: 'Widget', onHand: 100, unitCost: 20 };
    assert.equal(computeCountVariance(sku, 100).status, 'exact');
    assert.equal(computeCountVariance(sku, 98).status, 'minor_variance');
    assert.equal(computeCountVariance(sku, 80).status, 'investigate');
  });

  it('schedules Class A SKUs with urgent priority', () => {
    const schedule = buildCycleCountSchedule([
      { id: 'SKU-A', name: 'High Value', zoneId: 'Z-A', bin: 'A-1', abcClass: 'A', onHand: 50, daysSinceLastMove: 2 },
      { id: 'SKU-C', name: 'Low Value', zoneId: 'Z-C', bin: 'C-1', abcClass: 'C', onHand: 500, daysSinceLastMove: 2 }
    ]);
    assert.equal(schedule[0].skuId, 'SKU-A');
    assert.equal(schedule[0].priority, 'urgent');
  });

  it('generates reorder recommendations and shrinkage summary', () => {
    const recs = buildReorderRecommendations([
      { id: 'SKU-LOW', name: 'Low', onHand: 5, reserved: 2, reorderPoint: 20, unitCost: 10, velocity30d: 300 }
    ]);
    assert.equal(recs[0].needsOrder, true);
    assert.ok(recs[0].recommendedQty > 0);
    const summary = summarizeShrinkage([
      { status: 'exact', unitDiff: 0, financialImpact: 0 },
      { status: 'investigate', unitDiff: -5, financialImpact: -100 }
    ]);
    assert.equal(summary.accuracyPct, 50);
    assert.equal(summary.netUnits, -5);
  });
});
