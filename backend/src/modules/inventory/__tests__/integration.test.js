import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import inventoryRoutes from '../routes.js';
import { resetDb } from '../../../db/store.js';

let server;
let baseUrl;

before(() => new Promise((resolve) => {
  resetDb();
  const app = express();
  app.use(express.json());
  app.use('/api/inventory', inventoryRoutes);
  server = app.listen(0, () => {
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/inventory`;
    resolve();
  });
}));

after(() => new Promise((resolve) => {
  resetDb();
  server.close(resolve);
}));

describe('inventory API integration', () => {
  it('supports POST -> PATCH adjust -> GET lifecycle for SKUs', async () => {
    const createRes = await fetch(`${baseUrl}/skus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Integration Test Crate',
        category: 'Packaging',
        zoneId: 'Z-C',
        bin: 'C-09-01',
        onHand: 50,
        reorderPoint: 20,
        unitCost: 15,
        abcClass: 'B'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();

    const adjustRes = await fetch(`${baseUrl}/skus/${created.id}/adjust`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: -15, reason: 'Integration check' })
    });
    assert.equal(adjustRes.status, 200);
    const adjusted = await adjustRes.json();
    assert.equal(adjusted.onHand, 35);

    const listRes = await fetch(`${baseUrl}/skus?search=${encodeURIComponent(created.id)}`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].onHand, 35);
  });

  it('returns alerts, batches, and ABC summary', async () => {
    const [alertsRes, batchesRes, abcRes] = await Promise.all([
      fetch(`${baseUrl}/alerts`),
      fetch(`${baseUrl}/batches`),
      fetch(`${baseUrl}/abc-summary`)
    ]);
    assert.equal(alertsRes.status, 200);
    assert.equal(batchesRes.status, 200);
    assert.equal(abcRes.status, 200);
    assert.equal((await abcRes.json()).length, 3);
  });
});
