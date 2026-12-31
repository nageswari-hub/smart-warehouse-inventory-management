import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePurchaseOrderStatus } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePurchaseOrderStatus allows valid lifecycle transitions', () => {
  resetDb();
  // PO-5003 starts as 'scheduled'
  const arrived = updatePurchaseOrderStatus('PO-5003', { status: 'arrived' });
  assert.equal(arrived.status, 'arrived');

  const receiving = updatePurchaseOrderStatus('PO-5003', { status: 'receiving' });
  assert.equal(receiving.status, 'receiving');

  const qcPending = updatePurchaseOrderStatus('PO-5003', { status: 'qc_pending' });
  assert.equal(qcPending.status, 'qc_pending');

  const completed = updatePurchaseOrderStatus('PO-5003', { status: 'completed', qcStatus: 'passed' });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.qcStatus, 'passed');
});

test('updatePurchaseOrderStatus rejects invalid status jumps and leaves PO unchanged', () => {
  resetDb();
  const po = getDb().purchaseOrders.find((p) => p.id === 'PO-5003');
  const originalStatus = po.status;

  assert.throws(
    () => updatePurchaseOrderStatus('PO-5003', { status: 'completed' }),
    { status: 400, code: 'INVALID_STATUS_TRANSITION' }
  );
  assert.equal(po.status, originalStatus);
});

test('updatePurchaseOrderStatus rejects qc_pending -> completed when QC has not passed', () => {
  resetDb();
  const po = getDb().purchaseOrders.find((p) => p.id === 'PO-5004');
  assert.equal(po.status, 'qc_pending');

  assert.throws(
    () => updatePurchaseOrderStatus('PO-5004', { status: 'completed' }),
    { status: 400, code: 'QC_FAILED' }
  );
  assert.equal(po.status, 'qc_pending');
});
