import test from 'node:test';
import assert from 'node:assert/strict';
import { getInboundSummary } from './service.js';
import { handleGetSummary } from './controller.js';
import { getDb, resetDb } from '../../db/store.js';

const EXPECTED_KEYS = [
  'openPOs',
  'arrivingCount',
  'qcPending',
  'receivedUnits',
  'accuracy',
  'avgDockToStock'
];

test('handleGetSummary returns all six KPI fields with 200-compatible JSON payload', () => {
  resetDb();
  let jsonPayload = null;
  const res = {
    json(payload) {
      jsonPayload = payload;
      return this;
    }
  };

  handleGetSummary({}, res);

  assert.ok(jsonPayload && typeof jsonPayload === 'object');
  for (const key of EXPECTED_KEYS) {
    assert.ok(key in jsonPayload, `Missing KPI field: ${key}`);
  }
  assert.equal(jsonPayload.avgDockToStock, null);
});

test('getInboundSummary handles empty purchaseOrders safely with zero values and null avgDockToStock', () => {
  resetDb();
  const db = getDb();
  const originalPOs = db.purchaseOrders;
  db.purchaseOrders = [];

  try {
    const summary = getInboundSummary();
    assert.deepEqual(summary, {
      openPOs: 0,
      arrivingCount: 0,
      qcPending: 0,
      receivedUnits: 0,
      accuracy: 0,
      avgDockToStock: null
    });
  } finally {
    db.purchaseOrders = originalPOs;
    resetDb();
  }
});

test('getInboundSummary computes avgDockToStock when valid arrivedAt and completedAt timestamps exist', () => {
  resetDb();
  const db = getDb();
  const originalPOs = db.purchaseOrders;
  db.purchaseOrders = [
    {
      id: 'PO-TEST-1',
      status: 'completed',
      expectedQty: 100,
      receivedQty: 95,
      arrivedAt: '2026-01-01T00:00:00.000Z',
      completedAt: '2026-01-01T02:30:00.000Z'
    }
  ];

  try {
    const summary = getInboundSummary();
    assert.equal(summary.openPOs, 0);
    assert.equal(summary.receivedUnits, 95);
    assert.equal(summary.accuracy, 95);
    assert.equal(summary.avgDockToStock, 2.5);
  } finally {
    db.purchaseOrders = originalPOs;
    resetDb();
  }
});
