import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyVendorTier,
  buildSupplierScorecards,
  detectDockConflicts,
  planReceivingThroughput,
  summarizeDockSchedule
} from '../supplierScorecard.js';

describe('inbound supplier scorecard & dock scheduler', () => {
  it('classifies vendor tiers accurately', () => {
    assert.equal(classifyVendorTier(95), 'Strategic');
    assert.equal(classifyVendorTier(80), 'Approved');
    assert.equal(classifyVendorTier(60), 'Watchlist');
  });

  it('builds OTIF scorecards sorted highest first', () => {
    const cards = buildSupplierScorecards([
      { supplier: 'Vendor A', status: 'completed', qcStatus: 'passed', expectedQty: 100, receivedQty: 100, unitCost: 10 },
      { supplier: 'Vendor B', status: 'receiving', qcStatus: 'pending', expectedQty: 100, receivedQty: 20, unitCost: 10 }
    ]);
    assert.equal(cards[0].supplier, 'Vendor A');
    assert.equal(cards[0].tier, 'Strategic');
  });

  it('detects overlapping dock appointments under 90 min gap', () => {
    const base = Date.now();
    const conflicts = detectDockConflicts([
      { id: 'PO-1', dockDoor: 'DOCK-1', status: 'scheduled', eta: new Date(base).toISOString() },
      { id: 'PO-2', dockDoor: 'DOCK-1', status: 'arrived', eta: new Date(base + 30 * 60000).toISOString() }
    ], 90);
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].recommendedShiftMinutes, 60);
  });

  it('plans receiving throughput and dock summary', () => {
    const pos = [
      { id: 'PO-1', dockDoor: 'DOCK-1', status: 'receiving', expectedQty: 260, receivedQty: 0, eta: new Date().toISOString() }
    ];
    const plan = planReceivingThroughput(pos, 65, 2);
    assert.equal(plan.estimatedHours, 2);
    assert.equal(plan.shiftsRequired, 1);
    const sched = summarizeDockSchedule(pos);
    assert.equal(sched.length, 4);
    assert.equal(sched[0].status, 'busy');
  });
});
