import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import executiveRoutes from '../routes.js';

let server;
let baseUrl;

before(() => new Promise((resolve) => {
  const app = express();
  app.use('/api/executive', executiveRoutes);
  server = app.listen(0, () => {
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/executive`;
    resolve();
  });
}));

after(() => new Promise((resolve) => server.close(resolve)));

describe('executive API integration', () => {
  it('GET /summary returns KPI object', async () => {
    const res = await fetch(`${baseUrl}/summary`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.kpis);
    assert.equal(typeof body.kpis.totalInventoryValue, 'number');
  });

  it('GET /trends validates days param', async () => {
    const ok = await fetch(`${baseUrl}/trends?days=7`);
    assert.equal(ok.status, 200);
    const list = await ok.json();
    assert.equal(list.length, 7);

    const bad = await fetch(`${baseUrl}/trends?days=-5`);
    assert.equal(bad.status, 400);
  });

  it('GET /zones returns enriched zone array with sorting', async () => {
    const res = await fetch(`${baseUrl}/zones?sortBy=utilization`);
    assert.equal(res.status, 200);
    const zones = await res.json();
    assert.ok(zones.length > 0);
    assert.ok(zones[0].utilizationPct >= zones[zones.length - 1].utilizationPct);
  });

  it('GET /activity supports limit and module filter', async () => {
    const res = await fetch(`${baseUrl}/activity?limit=5&module=executive`);
    assert.equal(res.status, 200);
    const logs = await res.json();
    assert.ok(logs.every((l) => l.module === 'executive'));
  });

  it('GET /export returns CSV attachment', async () => {
    const res = await fetch(`${baseUrl}/export`);
    assert.equal(res.status, 200);
    assert.ok((res.headers.get('content-type') || '').includes('text/csv'));
    const text = await res.text();
    assert.ok(text.includes('Metric,Value'));
  });
});
