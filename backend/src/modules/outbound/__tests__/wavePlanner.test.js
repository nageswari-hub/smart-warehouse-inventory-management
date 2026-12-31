import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  recommendCarton,
  computeSlaRiskScore,
  buildPickWaves,
  buildCarrierSlaSummary,
  estimateLaborRequirement
} from '../wavePlanner.js';

describe('outbound wave planner & carrier SLA engine', () => {
  it('recommends appropriate carton sizes', () => {
    assert.equal(recommendCarton(5).code, 'BOX-S');
    assert.equal(recommendCarton(25).code, 'BOX-M');
    assert.equal(recommendCarton(60).code, 'BOX-L');
    assert.equal(recommendCarton(120).code, 'PALLET');
  });

  it('scores SLA risk for urgent vs shipped vs exception orders', () => {
    const now = Date.now();
    assert.equal(computeSlaRiskScore({ status: 'shipped' }, now).score, 0);
    assert.equal(computeSlaRiskScore({ status: 'exception' }, now).band, 'critical');
    const urgent = computeSlaRiskScore({
      status: 'pending',
      priority: 'urgent',
      slaCutoff: new Date(now + 30 * 60000).toISOString()
    }, now);
    assert.equal(urgent.band, 'critical');
  });

  it('builds prioritized pick waves and carrier SLA summaries', () => {
    const orders = [
      { id: 'SO-1', customer: 'A', carrier: 'FedEx', status: 'pending', priority: 'urgent', qty: 10, value: 500, slaCutoff: new Date(Date.now() + 3600000).toISOString() },
      { id: 'SO-2', customer: 'B', carrier: 'FedEx', status: 'shipped', priority: 'normal', qty: 20, value: 800, slaCutoff: new Date().toISOString() }
    ];
    const waves = buildPickWaves(orders, 2);
    assert.equal(waves.length, 1);
    assert.equal(waves[0].orders[0].id, 'SO-1');
    const carriers = buildCarrierSlaSummary(orders, [{ carrier: 'FedEx', status: 'delivered' }]);
    assert.equal(carriers[0].completionPct, 50);
    const labor = estimateLaborRequirement(orders, 50);
    assert.equal(labor.recommendedPickers, 1);
  });
});
