import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAvailable, calculateDaysOfSupply, calculateStockValue,
  classifyStock, enrichSku, enrichSkus
} from '../enrichment.js';
import {
  calculateDaysUntilExpiry, calculateSuggestedReorderQuantity,
  generateBatchExpiryAlerts, generateCriticalStockAlerts, generateDeadStockAlerts,
  generateInventoryAlerts, generateLowStockAlerts, generateQuarantineAlerts,
  generateStockAlerts
} from '../alerts.js';

const today = '2024-03-01';

function sku(overrides = {}) {
  return {
    id: 'SKU-1', name: 'Labels', zoneId: 'Z-C', abcClass: 'B',
    onHand: 20, reserved: 2, reorderPoint: 10, unitCost: 3.5,
    velocity30d: 60, daysSinceLastMove: 3, ...overrides
  };
}

function lot(overrides = {}) {
  return {
    id: 'LOT-1', skuId: 'SKU-1', quantity: 6, status: 'active',
    expiryDate: '2024-04-15', ...overrides
  };
}

describe('SKU enrichment', () => {
  it('deducts reservations once and clamps oversubscribed stock at zero', () => {
    assert.equal(calculateAvailable(20, 2), 18);
    assert.equal(calculateAvailable(20, 20), 0);
    assert.equal(calculateAvailable(20, 21), 0);
    assert.equal(calculateAvailable(0, 0), 0);
  });

  it('uses available units and 30-day demand, rounding to tenths of a day', () => {
    assert.equal(enrichSku(sku()).daysOfSupply, 9);
    assert.equal(calculateDaysOfSupply(4, 7), 17.1);
    assert.equal(calculateDaysOfSupply(0, 7), 0);
  });

  it('uses the no-demand sentinel but omits a misleading alert estimate', () => {
    const item = sku({ velocity30d: 0, onHand: 4 });
    assert.equal(enrichSku(item).daysOfSupply, 999);
    assert.equal(generateStockAlerts([item])[0].daysOfSupply, null);
  });

  it('values all on-hand stock including reservations and rounds once', () => {
    assert.equal(enrichSku(sku()).stockValue, 70);
    assert.equal(calculateStockValue(3, 3.5), 11);
    assert.equal(calculateStockValue('5', '2.25'), 11);
  });

  it('prioritizes shortages over inactivity and floors odd half-thresholds', () => {
    assert.equal(classifyStock(5, 11, 70), 'critical');
    assert.equal(classifyStock(6, 11, 70), 'low');
    assert.equal(classifyStock(11, 11, 70), 'low');
    assert.equal(classifyStock(12, 11, 59), 'healthy');
    assert.equal(classifyStock(12, 11, 60), 'dead');
  });

  it('triggers reorder at equality even when the on-hand gap is zero', () => {
    const item = enrichSku(sku({ onHand: 10 }));
    assert.equal(item.needsReorder, true);
    assert.equal(item.shortage, 0);
    assert.equal(generateLowStockAlerts([item])[0].shortage, 2);
  });
});

describe('stock shortage alerts', () => {
  it('does not alert above the reorder point with stock available', () => {
    assert.deepEqual(generateStockAlerts([sku({ onHand: 11 })]), []);
  });

  it('reports available stock, shortage, supply and identity for a warning', () => {
    const items = [sku({ onHand: 8 })];
    const alerts = generateLowStockAlerts(items);
    assert.equal(alerts.length, 1);
    const alert = alerts[0];
    assert.deepEqual([alert.type, alert.severity, alert.skuId, alert.name],
      ['low_stock', 'warning', 'SKU-1', 'Labels']);
    assert.deepEqual([alert.available, alert.shortage, alert.shortagePercentage,
      alert.suggestedReorderQuantity, alert.daysOfSupply], [6, 4, 40, 4, 3]);
    assert.deepEqual(generateCriticalStockAlerts(items), []);
  });

  it('emits only a critical alert at half the reorder point', () => {
    const items = [sku({ onHand: 5 })];
    assert.deepEqual(generateLowStockAlerts(items), []);
    assert.deepEqual(generateCriticalStockAlerts(items).map(a => a.id), ['ALT-CRIT-SKU-1']);
  });

  for (const onHand of [0, 20]) {
    it(`escalates zero availability with ${onHand} units on hand`, () => {
      const items = [sku({ onHand, reserved: onHand })];
      const alerts = generateStockAlerts(items);
      assert.equal(alerts.length, 1);
      const alert = alerts[0];
      assert.deepEqual([alert.severity, alert.available, alert.shortagePercentage,
        alert.suggestedReorderQuantity], ['critical', 0, 100, 10]);
    });
  }

  it('uses explicit targets or the reorder point, never capacity or a negative gap', () => {
    const item = sku({ onHand: 8, maxCapacity: 500 });
    assert.equal(calculateSuggestedReorderQuantity(item), 4);
    assert.equal(calculateSuggestedReorderQuantity({ ...item, targetStock: 25 }), 19);
    assert.equal(calculateSuggestedReorderQuantity({ ...item, targetStockLevel: 3 }), 0);
    assert.equal(generateStockAlerts([{ ...item, targetStock: 25 }])[0].suggestedReorderQuantity, 19);
  });
});

describe('dead stock', () => {
  for (const days of [60, 91]) {
    it(`reports remaining inventory and value after ${days} inactive days`, () => {
      const alerts = generateDeadStockAlerts([sku({ daysSinceLastMove: days })]);
      assert.equal(alerts.length, 1);
      const a = alerts[0];
      assert.deepEqual([a.type, a.severity, a.inactiveDays, a.onHand, a.stockValue],
        ['dead_stock', 'info', days, 20, 70]);
    });
  }

  it('excludes recent movement, missing history and exhausted stock', () => {
    for (const daysSinceLastMove of [0, 59, null, undefined, 'invalid']) {
      assert.deepEqual(generateDeadStockAlerts([sku({ daysSinceLastMove })]), []);
    }
    assert.deepEqual(generateDeadStockAlerts([sku({ onHand: 0, daysSinceLastMove: 90 })]), []);
  });
});

describe('batch expiry and quarantine', () => {
  for (const [date, days, type] of [
    ['2024-02-29', -1, 'expired'],
    ['2024-03-01', 0, 'expiring_soon'],
    ['2024-03-10', 9, 'expiring_soon'],
    ['2024-03-31', 30, 'expiring_soon'],
    ['2024-04-01', 31, null]
  ]) {
    it(`classifies a batch expiring in ${days} days as ${type ?? 'outside the window'}`, () => {
      assert.equal(calculateDaysUntilExpiry(date, today), days);
      const alerts = generateBatchExpiryAlerts([lot({ expiryDate: date })], [sku()], today);
      if (!type) return assert.deepEqual(alerts, []);
      assert.equal(alerts.length, 1);
      const a = alerts[0];
      assert.deepEqual([a.batchId, a.skuName, a.type, a.severity, a.daysUntilExpiry, a.valueAtRisk],
        ['LOT-1', 'Labels', type, 'critical', days, 21]);
    });
  }

  it('compares UTC calendar dates across offsets and leap days', () => {
    assert.equal(calculateDaysUntilExpiry('2024-03-02', '2024-03-01T23:30:00-05:00'), 0);
    assert.equal(calculateDaysUntilExpiry(today, '2024-02-28'), 2);
    assert.equal(calculateDaysUntilExpiry('2024-03-02T01:00:00+03:00', today), 0);
  });

  it('does not infer expiry for absent, malformed or impossible dates', () => {
    for (const expiryDate of [undefined, null, '', 'bad', '2023-02-29', '2024-04-31']) {
      assert.equal(calculateDaysUntilExpiry(expiryDate, today), null);
      assert.deepEqual(generateBatchExpiryAlerts([lot({ expiryDate })], [], today), []);
    }
  });

  it('retains an explicit expiring-soon flag without inventing remaining days', () => {
    const batch = lot({ status: 'expiring_soon', expiryDate: null });
    const [alert] = generateBatchExpiryAlerts([batch], [], today);
    assert.equal(alert.type, 'expiring_soon');
    assert.equal(alert.daysUntilExpiry, null);
  });

  it('reports the quarantine reason and affected value independent of expiry', () => {
    const batch = lot({ status: 'quarantined', quarantineReason: 'Damaged seal' });
    const [a] = generateQuarantineAlerts([batch], [sku()]);
    assert.deepEqual([a.type, a.severity, a.quantity, a.reason, a.valueAtRisk],
      ['quarantined', 'warning', 6, 'Damaged seal', 21]);
    assert.deepEqual(generateBatchExpiryAlerts([batch], [sku()], today), []);
  });

  it('excludes depleted lots even when both expired and quarantined', () => {
    const batch = lot({ quantity: 0, status: 'quarantined', expiryDate: '2024-02-01' });
    assert.deepEqual(generateInventoryAlerts([], [batch], today), []);
  });
});

describe('combined severity, ordering and data integrity', () => {
  it('orders critical, warning and informational risks and preserves distinct lot risks', () => {
    const items = [sku({ daysSinceLastMove: 61 }), sku({ id: 'B', onHand: 8 }), sku({ id: 'C', onHand: 0 })];
    const batch = lot({ status: 'quarantined', expiryDate: '2024-02-28' });
    const alerts = generateInventoryAlerts([...items, items[0]], [batch, batch], today);
    assert.deepEqual(alerts.map(a => a.severity), ['critical', 'critical', 'warning', 'warning', 'info']);
    assert.deepEqual(alerts.map(a => a.type), ['low_stock', 'expired', 'low_stock', 'quarantined', 'dead_stock']);
    assert.equal(new Set(alerts.map(a => a.id)).size, 5);
    assert.deepEqual(alerts.map(a => a.id), generateInventoryAlerts(items, [batch], today).map(a => a.id));
  });

  it('keeps the highest severity for duplicate SKU codes regardless of case or input order', () => {
    const items = [sku({ onHand: 8 }), sku({ id: 'sku-1', onHand: 1 })];
    for (const input of [items, items.toReversed()]) {
      const alerts = generateStockAlerts(input);
      assert.equal(alerts.length, 1);
      assert.equal(alerts[0].severity, 'critical');
      assert.equal(alerts[0].available, 0);
    }
  });

  it('sorts equal severities by descending shortage and breaks ties by SKU ID', () => {
    const items = [sku({ id: 'B', onHand: 8 }), sku({ id: 'C', onHand: 6 }), sku({ id: 'A', onHand: 8 })];
    for (const input of [items, items.toReversed()]) {
      assert.deepEqual(generateStockAlerts(input).map(a => a.skuId), ['C', 'A', 'B']);
    }
  });

  it('returns no records or alerts for empty collections', () => {
    assert.deepEqual(enrichSkus([]), []);
    assert.deepEqual(generateInventoryAlerts([], [], today), []);
  });

  it('handles missing optional fields and a zero threshold without division by zero', () => {
    const [a] = generateStockAlerts([{ id: 'EMPTY', onHand: 0 }]);
    assert.deepEqual([a.name, a.zoneId, a.abcClass, a.shortagePercentage, a.suggestedReorderQuantity],
      ['EMPTY', null, null, 0, 0]);
    assert.deepEqual(generateStockAlerts([{ id: 'FULL', onHand: 5 }]), []);
  });

  it('keeps calculated quantities, supply and valuation finite for bad numeric inputs', () => {
    for (const bad of [undefined, NaN, Infinity, -Infinity, 'bad', -5]) {
      const item = sku({ onHand: 4, reserved: bad, unitCost: bad, velocity30d: bad });
      const enriched = enrichSku(item);
      assert.deepEqual([enriched.available, enriched.daysOfSupply, enriched.stockValue], [4, 999, 0]);
      const [alert] = generateStockAlerts([item]);
      assert.deepEqual([alert.shortage, alert.shortagePercentage, alert.suggestedReorderQuantity], [6, 60, 6]);
      assert.equal(calculateAvailable(bad, 0), 0);
    }
  });

  it('leaves frozen SKU and batch collections intact throughout enrichment and alerting', () => {
    const items = Object.freeze([Object.freeze(sku({ onHand: 4, daysSinceLastMove: 90 }))]);
    const lots = Object.freeze([Object.freeze(lot({ status: 'quarantined', expiryDate: today }))]);
    const original = structuredClone({ items, lots });
    const enriched = enrichSkus(items);
    assert.notEqual(enriched[0], items[0]);
    assert.equal(generateInventoryAlerts(items, lots, today).length, 4);
    assert.deepEqual({ items, lots }, original);
  });

  it('classifies 10,000 SKUs without dropping or duplicating shortage alerts', () => {
    const items = Array.from({ length: 10000 }, (_, i) =>
      sku({ id: 'SKU-' + i, onHand: [0, 8, 20, 30][i % 4] }));
    const enriched = enrichSkus(items);
    assert.equal(enriched.length, 10000);
    const alerts = generateInventoryAlerts(enriched, [], today);
    assert.equal(alerts.length, 5000);
    assert.equal(new Set(alerts.map(a => a.skuId)).size, 5000);
    assert.equal(alerts.filter(a => a.severity === 'critical').length, 2500);
    assert.equal(alerts.filter(a => a.severity === 'warning').length, 2500);
  });
});
