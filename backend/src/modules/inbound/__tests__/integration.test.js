import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import inboundRoutes from '../routes.js';
import { resetDb } from '../../../db/store.js';

let server;
let baseUrl;

before(() => new Promise((resolve) => {
  resetDb();
  const app = express();
  app.use(express.json());
  app.use('/api/inbound', inboundRoutes);
  server = app.listen(0, () => {
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/inbound`;
    resolve();
  });
}));

after(() => new Promise((resolve) => {
  resetDb();
  server.close(resolve);
}));

describe('inbound API integration', () => {
  it('completes PO create -> arrived -> receive -> QC pass -> put-away complete', async () => {
    const createRes = await fetch(`${baseUrl}/purchase-orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplier: 'Integration Test Supplier',
        skuId: 'SKU-1002',
        expectedQty: 40,
        dockDoor: 'DOCK-3'
      })
    });
    assert.equal(createRes.status, 201);
    const createdPo = await createRes.json();
    assert.equal(createdPo.status, 'scheduled');

    const arriveRes = await fetch(`${baseUrl}/purchase-orders/${createdPo.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'arrived' })
    });
    assert.equal(arriveRes.status, 200);

    const receiveRes = await fetch(`${baseUrl}/purchase-orders/${createdPo.id}/receive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: 40, assignee: 'QA Crew' })
    });
    assert.equal(receiveRes.status, 201);
    const received = await receiveRes.json();
    assert.equal(received.purchaseOrder.receivedQty, 40);
    assert.equal(received.putAwayTask.status, 'pending');

    const qcRes = await fetch(`${baseUrl}/purchase-orders/${createdPo.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed', qcStatus: 'passed' })
    });
    assert.equal(qcRes.status, 200);

    const taskRes = await fetch(`${baseUrl}/putaway-tasks/${received.putAwayTask.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' })
    });
    assert.equal(taskRes.status, 200);
    const updatedTask = await taskRes.json();
    assert.equal(updatedTask.status, 'completed');
  });

  it('GET /summary returns inbound KPI rollup matching service contract', async () => {
    const res = await fetch(`${baseUrl}/summary`);
    assert.equal(res.status, 200);
    const summary = await res.json();
    assert.equal(typeof summary.openPOs, 'number');
    assert.equal(typeof summary.arrivingCount, 'number');
    assert.equal(typeof summary.qcPending, 'number');
    assert.equal(typeof summary.receivedUnits, 'number');
    assert.equal(typeof summary.accuracy, 'number');
  });
});
