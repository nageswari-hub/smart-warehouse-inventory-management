import test from 'node:test';
import assert from 'node:assert/strict';
import { receivePurchaseOrder } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('receivePurchaseOrder rejects receiving when PO is still scheduled without mutating PO or inventory', () => {
  resetDb();
  const db = getDb();
  // PO-5003 is seeded with status: 'scheduled'
  const po = db.purchaseOrders.find((p) => p.id === 'PO-5003');
  const sku = db.skus.find((s) => s.id === po.skuId);
  const initialReceived = po.receivedQty;
  const initialOnHand = sku.onHand;

  assert.throws(
    () => receivePurchaseOrder('PO-5003', { quantity: 10 }),
    { status: 400, code: 'INVALID_RECEIVING_STATUS' }
  );

  assert.equal(po.status, 'scheduled');
  assert.equal(po.receivedQty, initialReceived);
  assert.equal(sku.onHand, initialOnHand);
});

test('receivePurchaseOrder allows receiving when PO has arrived', () => {
  resetDb();
  // PO-5002 is seeded with status: 'arrived', expectedQty: 60
  const result = receivePurchaseOrder('PO-5002', { quantity: 20 });
  assert.equal(result.purchaseOrder.receivedQty, 20);
  assert.equal(result.purchaseOrder.status, 'receiving');
});
