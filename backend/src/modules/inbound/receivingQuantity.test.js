import test from 'node:test';
import assert from 'node:assert/strict';
import { receivePurchaseOrder } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('receivePurchaseOrder accepts valid quantity within remaining ordered quantity', () => {
  resetDb();
  const db = getDb();
  const poBefore = db.purchaseOrders.find((p) => p.id === 'PO-5001');
  const skuBefore = db.skus.find((s) => s.id === poBefore.skuId);
  const initialOnHand = skuBefore.onHand;
  const initialTasksCount = db.putAwayTasks.length;

  const result = receivePurchaseOrder('PO-5001', { quantity: 40 });

  assert.equal(result.purchaseOrder.receivedQty, 300);
  assert.equal(result.purchaseOrder.status, 'receiving');
  assert.equal(skuBefore.onHand, initialOnHand + 40);
  assert.equal(db.putAwayTasks.length, initialTasksCount + 1);
  assert.equal(result.putAwayTask.qty, 40);
});

test('receivePurchaseOrder rejects zero and negative quantities without mutating state', () => {
  resetDb();
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === 'PO-5001');
  const sku = db.skus.find((s) => s.id === po.skuId);
  const initialReceived = po.receivedQty;
  const initialOnHand = sku.onHand;
  const initialTasksCount = db.putAwayTasks.length;

  assert.throws(
    () => receivePurchaseOrder('PO-5001', { quantity: 0 }),
    { status: 400, code: 'INVALID_QTY' }
  );
  assert.throws(
    () => receivePurchaseOrder('PO-5001', { quantity: -5 }),
    { status: 400, code: 'INVALID_QTY' }
  );

  assert.equal(po.receivedQty, initialReceived);
  assert.equal(sku.onHand, initialOnHand);
  assert.equal(db.putAwayTasks.length, initialTasksCount);
});

test('receivePurchaseOrder rejects quantity exceeding remaining ordered quantity without mutating state', () => {
  resetDb();
  const db = getDb();
  // PO-5001 has expectedQty: 400, receivedQty: 260 -> remaining: 140
  const po = db.purchaseOrders.find((p) => p.id === 'PO-5001');
  const sku = db.skus.find((s) => s.id === po.skuId);
  const initialReceived = po.receivedQty;
  const initialOnHand = sku.onHand;
  const initialTasksCount = db.putAwayTasks.length;

  assert.throws(
    () => receivePurchaseOrder('PO-5001', { quantity: 141 }),
    { status: 400, code: 'EXCEEDS_REMAINING_QTY' }
  );

  assert.equal(po.receivedQty, initialReceived);
  assert.equal(sku.onHand, initialOnHand);
  assert.equal(db.putAwayTasks.length, initialTasksCount);
});
