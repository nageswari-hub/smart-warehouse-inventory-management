import test from 'node:test';
import assert from 'node:assert/strict';
import { createPurchaseOrder } from './service.js';
import { resetDb } from '../../db/store.js';

test('createPurchaseOrder rejects missing or whitespace-only supplier', () => {
  resetDb();
  assert.throws(
    () => createPurchaseOrder({ supplier: '   ', skuId: 'SKU-1002', expectedQty: 50 }),
    { status: 400, code: 'VALIDATION_ERROR' }
  );
  assert.throws(
    () => createPurchaseOrder({ skuId: 'SKU-1002', expectedQty: 50 }),
    { status: 400, code: 'VALIDATION_ERROR' }
  );
});

test('createPurchaseOrder rejects missing skuId or non-positive expectedQty', () => {
  resetDb();
  assert.throws(
    () => createPurchaseOrder({ supplier: 'Acme Supply', expectedQty: 50 }),
    { status: 400, code: 'VALIDATION_ERROR' }
  );
  assert.throws(
    () => createPurchaseOrder({ supplier: 'Acme Supply', skuId: 'SKU-1002', expectedQty: 0 }),
    { status: 400, code: 'VALIDATION_ERROR' }
  );
  assert.throws(
    () => createPurchaseOrder({ supplier: 'Acme Supply', skuId: 'SKU-1002', expectedQty: -10 }),
    { status: 400, code: 'VALIDATION_ERROR' }
  );
});

test('createPurchaseOrder creates a scheduled purchase order for valid input', () => {
  resetDb();
  const created = createPurchaseOrder({
    supplier: 'Acme Supply',
    skuId: 'SKU-1002',
    expectedQty: 75,
    dockDoor: 'DOCK-2'
  });

  assert.equal(created.supplier, 'Acme Supply');
  assert.equal(created.skuId, 'SKU-1002');
  assert.equal(created.expectedQty, 75);
  assert.equal(created.status, 'scheduled');
  assert.equal(created.completionPct, 0);
});
