import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { getDb, saveDb } from '../../db/store.js';
import {
  ORDER_STATUSES,
  DISPATCH_STATUSES,
  canTransitionOrderStatus,
  validateOrderTransition,
  isValidDispatchStatus,
  validateDispatchTransition
} from './picking.js';
import { validateSalesOrderInput } from './validators.js';
import { reserveStockForOrder } from './reservation.js';
import { generateDispatchForOrder } from './dispatch.js';
import {
  getOutboundSummary,
  listSalesOrders,
  createSalesOrder,
  updateOrderStatus,
  listDispatches,
  updateDispatchStatus
} from './service.js';
import {
  getSummary,
  getOrders,
  postOrder,
  patchOrderStatus,
  getDispatches,
  patchDispatchStatus
} from './controller.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

describe('outbound module', () => {
  let dbSnapshot;
  let testSkuId;

  before(() => {
    dbSnapshot = JSON.parse(JSON.stringify(getDb()));
    const db = getDb();
    testSkuId = 'SKU-TEST-OUTBOUND';
    db.skus.push({
      id: testSkuId,
      name: 'Outbound Test SKU',
      category: 'Test',
      zoneId: 'Z-A',
      bin: 'A-01-01',
      onHand: 20,
      reserved: 0,
      unitCost: 25,
      daysSinceLastMove: 3
    });
    saveDb(db);
  });

  after(() => {
    saveDb(dbSnapshot);
  });

  describe('picking rules', () => {
    it('defines allowed order and dispatch statuses', () => {
      assert.deepEqual(ORDER_STATUSES, [
        'pending',
        'picking',
        'packing',
        'ready_to_ship',
        'shipped',
        'exception'
      ]);
      assert.deepEqual(DISPATCH_STATUSES, ['staged', 'in_transit', 'delivered']);
    });

    it('allows sequential order transitions and rejects invalid ones', () => {
      assert.equal(validateOrderTransition('pending', 'picking'), true);
      assert.equal(validateOrderTransition('picking', 'packing'), true);
      assert.equal(validateOrderTransition('packing', 'ready_to_ship'), true);
      assert.equal(validateOrderTransition('ready_to_ship', 'shipped'), true);
      assert.equal(canTransitionOrderStatus('pending', 'shipped'), false);
      assert.throws(() => validateOrderTransition('pending', 'shipped'), {
        status: 400,
        code: 'INVALID_TRANSITION'
      });
      assert.throws(() => validateOrderTransition('pending', 'unknown'), {
        status: 400,
        code: 'INVALID_STATUS'
      });
    });

    it('validates dispatch statuses and sequential transitions', () => {
      assert.equal(isValidDispatchStatus('staged'), true);
      assert.equal(isValidDispatchStatus('bad'), false);
      assert.equal(validateDispatchTransition('staged', 'in_transit'), true);
      assert.equal(validateDispatchTransition('in_transit', 'delivered'), true);
      assert.throws(() => validateDispatchTransition('staged', 'delivered'), {
        status: 400,
        code: 'INVALID_TRANSITION'
      });
    });
  });

  describe('validators', () => {
    it('normalizes valid sales order input and defaults priority', () => {
      const result = validateSalesOrderInput({
        customer: '  Acme Corp ',
        skuId: ' SKU-1001 ',
        qty: '3'
      });
      assert.deepEqual(result, {
        customer: 'Acme Corp',
        skuId: 'SKU-1001',
        qty: 3,
        priority: 'normal'
      });
    });

    it('rejects missing fields, non-positive qty, and invalid priority', () => {
      assert.throws(() => validateSalesOrderInput({ skuId: 'SKU-1', qty: 2 }), {
        status: 400,
        code: 'VALIDATION_ERROR'
      });
      assert.throws(() => validateSalesOrderInput({ customer: 'Acme', skuId: 'SKU-1', qty: 0 }), {
        status: 400,
        code: 'INVALID_QUANTITY'
      });
      assert.throws(
        () => validateSalesOrderInput({ customer: 'Acme', skuId: 'SKU-1', qty: 2, priority: 'low' }),
        { status: 400, code: 'INVALID_PRIORITY' }
      );
    });
  });

  describe('reservation & dispatch helpers', () => {
    it('reserves stock once and blocks duplicates or insufficient stock', () => {
      const localDb = {
        skus: [{ id: 'S1', onHand: 10, reserved: 2 }],
        salesOrders: []
      };
      const first = reserveStockForOrder({ db: localDb, orderId: 'SO-1', skuId: 'S1', qty: 5 });
      assert.equal(first.reserved, true);
      assert.equal(first.duplicate, false);
      assert.equal(localDb.skus[0].reserved, 7);

      localDb.salesOrders.push({ id: 'SO-1', stockReserved: true });
      const dup = reserveStockForOrder({ db: localDb, orderId: 'SO-1', skuId: 'S1', qty: 5 });
      assert.equal(dup.reserved, true);
      assert.equal(dup.duplicate, true);
      assert.equal(localDb.skus[0].reserved, 7);

      const short = reserveStockForOrder({ db: localDb, orderId: 'SO-2', skuId: 'S1', qty: 4 });
      assert.equal(short.reserved, false);
      assert.equal(short.reason, 'INSUFFICIENT_STOCK');
    });

    it('generates a dispatch record and prevents duplicates for the same order', () => {
      const localDb = { dispatches: [] };
      const order = { id: 'SO-TEST-DUP', carrier: 'UPS' };
      const first = generateDispatchForOrder({ db: localDb, order });
      assert.equal(first.created, true);
      assert.equal(first.dispatch.orderId, 'SO-TEST-DUP');
      assert.equal(first.dispatch.dockDoor, 'OUT-1');
      assert.ok(first.dispatch.trackingNo.startsWith('UP-'));

      const second = generateDispatchForOrder({ db: localDb, order });
      assert.equal(second.created, false);
      assert.equal(second.dispatch.id, first.dispatch.id);
    });
  });

  describe('outbound service & controller flow', () => {
    it('returns outbound summary', () => {
      const summary = getOutboundSummary();
      assert.equal(typeof summary.totalOrders, 'number');
      assert.equal(typeof summary.activeDispatches, 'number');

      const res = createMockRes();
      getSummary({}, res, (err) => {
        throw err;
      });
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.totalOrders, summary.totalOrders);
    });

    it('creates a sales order, transitions to shipped, creates dispatch, and updates dispatch status', () => {
      const postRes = createMockRes();
      postOrder(
        {
          body: {
            customer: 'Outbound Test Co',
            skuId: testSkuId,
            qty: 4,
            priority: 'high',
            carrier: 'FedEx Test'
          }
        },
        postRes,
        (err) => {
          throw err;
        }
      );
      assert.equal(postRes.statusCode, 201);
      const orderId = postRes.body.id;
      assert.equal(postRes.body.status, 'pending');
      assert.equal(postRes.body.stockReserved, true);

      const orders = listSalesOrders({ search: 'Outbound Test Co' });
      assert.ok(orders.some((o) => o.id === orderId));

      const invalidOrderRes = createMockRes();
      let forwardedErr;
      patchOrderStatus(
        { params: { id: orderId }, body: { status: 'shipped' } },
        invalidOrderRes,
        (err) => {
          forwardedErr = err;
        }
      );
      assert.equal(forwardedErr.status, 400);
      assert.equal(forwardedErr.code, 'INVALID_TRANSITION');

      updateOrderStatus(orderId, { status: 'picking' });
      updateOrderStatus(orderId, { status: 'packing' });
      updateOrderStatus(orderId, { status: 'ready_to_ship' });
      const shipped = updateOrderStatus(orderId, { status: 'shipped' });
      assert.equal(shipped.order.status, 'shipped');
      assert.ok(shipped.dispatch);

      const dispatchId = shipped.dispatch.id;
      const filtered = listDispatches({ status: 'in_transit', carrier: 'fedex test' });
      assert.ok(filtered.some((d) => d.id === dispatchId && d.customer === 'Outbound Test Co'));
      assert.deepEqual(listDispatches({ carrier: 'no-such-carrier' }), []);

      const dspRes = createMockRes();
      patchDispatchStatus(
        { params: { id: dispatchId }, body: { status: 'delivered' } },
        dspRes,
        (err) => {
          throw err;
        }
      );
      assert.equal(dspRes.statusCode, 200);
      assert.equal(dspRes.body.status, 'delivered');
    });

    it('returns 404/400 errors for missing records and invalid inputs', () => {
      assert.throws(() => createSalesOrder({ customer: '', skuId: testSkuId, qty: 1 }), {
        status: 400,
        code: 'VALIDATION_ERROR'
      });
      assert.throws(() => updateOrderStatus('SO-MISSING-999', { status: 'picking' }), {
        status: 404,
        code: 'ORDER_NOT_FOUND'
      });
      assert.throws(() => updateDispatchStatus('DSP-MISSING-999', { status: 'delivered' }), {
        status: 404,
        code: 'DISPATCH_NOT_FOUND'
      });
      const existingDispatch = getDb().dispatches[0];
      if (existingDispatch) {
        assert.throws(() => updateDispatchStatus(existingDispatch.id, { status: 'bad_status' }), {
          status: 400,
          code: 'INVALID_STATUS'
        });
      }

      const ordersRes = createMockRes();
      getOrders({ query: {} }, ordersRes, (err) => {
        throw err;
      });
      assert.equal(ordersRes.statusCode, 200);
      assert.ok(Array.isArray(ordersRes.body));

      const dispatchesRes = createMockRes();
      getDispatches({ query: {} }, dispatchesRes, (err) => {
        throw err;
      });
      assert.equal(dispatchesRes.statusCode, 200);
      assert.ok(Array.isArray(dispatchesRes.body));
    });
  });
});
