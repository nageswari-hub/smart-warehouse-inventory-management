import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import outboundRoutes from '../routes.js';
import { resetDb } from '../../../db/store.js';

let server;
let baseUrl;

before(() => new Promise((resolve) => {
  resetDb();
  const app = express();
  app.use(express.json());
  app.use('/api/outbound', outboundRoutes);
  server = app.listen(0, () => {
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/outbound`;
    resolve();
  });
}));

after(() => new Promise((resolve) => {
  resetDb();
  server.close(resolve);
}));

describe('outbound API integration', () => {
  it('completes order create -> picking -> packing -> ready -> shipped -> dispatch delivered', async () => {
    const createRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: 'Integration Retail Co',
        skuId: 'SKU-1005',
        qty: 5,
        priority: 'high',
        carrier: 'FedEx Ground'
      })
    });
    assert.equal(createRes.status, 201);
    const order = await createRes.json();
    assert.equal(order.status, 'pending');

    for (const nextStatus of ['picking', 'packing', 'ready_to_ship', 'shipped']) {
      const res = await fetch(`${baseUrl}/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, picker: 'QA Picker' })
      });
      assert.equal(res.status, 200);
    }

    const dispRes = await fetch(`${baseUrl}/dispatches`);
    assert.equal(dispRes.status, 200);
    const dispatches = await dispRes.json();
    const createdDispatch = dispatches.find((d) => d.orderId === order.id);
    assert.ok(createdDispatch);

    const deliverRes = await fetch(`${baseUrl}/dispatches/${createdDispatch.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'delivered' })
    });
    assert.equal(deliverRes.status, 200);
    const delivered = await deliverRes.json();
    assert.equal(delivered.status, 'delivered');
  });

  it('GET /summary returns pipeline metrics', async () => {
    const res = await fetch(`${baseUrl}/summary`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(typeof body.totalOrders, 'number');
    assert.equal(typeof body.slaAtRisk, 'number');
  });
});
