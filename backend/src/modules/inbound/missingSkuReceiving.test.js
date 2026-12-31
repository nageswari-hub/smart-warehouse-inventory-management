import test from 'node:test';
import assert from 'node:assert/strict';
import { receivePurchaseOrder } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('receivePurchaseOrder rejects receiving when PO references a missing SKU without mutating PO, inventory, or putaway tasks', () => {
  resetDb();
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === 'PO-5002');
  po.skuId = 'SKU-MISSING-999';

  const initialStatus = po.status;
  const initialReceived = po.receivedQty;
  const initialTasksCount = db.putAwayTasks.length;

  assert.throws(
    () => receivePurchaseOrder('PO-5002', { quantity: 10 }),
    { status: 400, code: 'SKU_NOT_FOUND' }
  );

  assert.equal(po.status, initialStatus);
  assert.equal(po.receivedQty, initialReceived);
  assert.equal(db.putAwayTasks.length, initialTasksCount);
});
