import test from 'node:test';
import assert from 'node:assert/strict';
import { createPurchaseOrder } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('createPurchaseOrder accepts a new unique PO number', () => {
  resetDb();
  const created = createPurchaseOrder({
    id: 'PO-9999',
    supplier: 'New Supplier',
    skuId: 'SKU-1002',
    expectedQty: 40
  });

  assert.equal(created.id, 'PO-9999');
  assert.equal(created.status, 'scheduled');
});

test('createPurchaseOrder rejects duplicate PO number (case-insensitive) with 409 and leaves store unchanged', () => {
  resetDb();
  const beforeCount = getDb().purchaseOrders.length;

  assert.throws(
    () =>
      createPurchaseOrder({
        id: 'po-5001',
        supplier: 'Duplicate Supplier',
        skuId: 'SKU-1002',
        expectedQty: 25
      }),
    { status: 409, code: 'DUPLICATE_PO' }
  );

  assert.equal(getDb().purchaseOrders.length, beforeCount);
});
