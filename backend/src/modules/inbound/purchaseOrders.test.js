import test from 'node:test';
import assert from 'node:assert/strict';
import { listPurchaseOrders } from './service.js';
import { handleListPurchaseOrders } from './controller.js';
import { resetDb } from '../../db/store.js';

test('listPurchaseOrders returns all seeded purchase orders', () => {
  resetDb();
  const items = listPurchaseOrders();
  assert.equal(Array.isArray(items), true);
  assert.equal(items.length, 7);
});

test('listPurchaseOrders filters by status', () => {
  resetDb();
  const arrived = listPurchaseOrders({ status: 'arrived' });
  assert.equal(arrived.length, 1);
  assert.equal(arrived[0].id, 'PO-5002');
});

test('listPurchaseOrders searches by PO number and supplier case-insensitively', () => {
  resetDb();
  const byId = listPurchaseOrders({ search: 'po-5003' });
  assert.equal(byId.length, 1);
  assert.equal(byId[0].id, 'PO-5003');

  const bySupplier = listPurchaseOrders({ search: 'zebratech' });
  assert.equal(bySupplier.length, 1);
  assert.equal(bySupplier[0].supplier, 'ZebraTech Logistics');
});

test('listPurchaseOrders combines status and search filters and returns empty array when unmatched', () => {
  resetDb();
  const combined = listPurchaseOrders({ status: 'completed', search: 'safewrap' });
  assert.equal(combined.length, 1);
  assert.equal(combined[0].id, 'PO-5005');

  const unmatched = listPurchaseOrders({ status: 'arrived', search: 'safewrap' });
  assert.deepEqual(unmatched, []);
});

test('handleListPurchaseOrders passes query parameters and returns JSON array', () => {
  resetDb();
  let jsonPayload = null;
  const res = {
    json(payload) {
      jsonPayload = payload;
      return this;
    }
  };

  handleListPurchaseOrders({ query: { status: 'qc_pending', search: 'omnirfid' } }, res);

  assert.equal(Array.isArray(jsonPayload), true);
  assert.equal(jsonPayload.length, 1);
  assert.equal(jsonPayload[0].id, 'PO-5004');
});
