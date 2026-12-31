import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import executiveRoutes from '../routes.js';
import inventoryRoutes from '../../inventory/routes.js';
import inboundRoutes from '../../inbound/routes.js';
import outboundRoutes from '../../outbound/routes.js';
import { resetDb } from '../../../db/store.js';
let server;
let base;
before(() => new Promise((resolve) => {
  resetDb();
  const app = express();
  app.use(express.json());
  app.use('/api/executive', executiveRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/inbound', inboundRoutes);
  app.use('/api/outbound', outboundRoutes);
  server = app.listen(0, () => {
    const { port } = server.address();
    base = `http://127.0.0.1:${port}/api`;
    resolve();
  });
}));
after(() => new Promise((resolve) => {
  resetDb();
  server.close(resolve);
}));
describe('new analytics & optimization API endpoints', () => {
  it('executive forecast, health-score, anomalies & capacity-runway return 200', async () => {
    const [fc, hs, an, cr] = await Promise.all([
      fetch(`${base}/executive/forecast?days=14`),
      fetch(`${base}/executive/health-score`),
      fetch(`${base}/executive/anomalies?days=14`),
      fetch(`${base}/executive/capacity-runway?dailyInflow=20`)
    ]);
    assert.equal(fc.status, 200);
    assert.equal(hs.status, 200);
    assert.equal(an.status, 200);
    assert.equal(cr.status, 200);
    const forecast = await fc.json();
    assert.equal(forecast.inboundForecast.points.length, 7);
    const health = await hs.json();
    assert.ok(['A', 'B', 'C', 'D', 'F'].includes(health.grade));
  });
  it('inventory cycle-count schedule, evaluation & reorder recommendations return 200', async () => {
    const sch = await fetch(`${base}/inventory/cycle-count/schedule?priority=urgent`);
    assert.equal(sch.status, 200);
    const evalRes = await fetch(`${base}/inventory/cycle-count/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ counts: [{ skuId: 'SKU-1001', physicalQty: 140 }] })
    });
    assert.equal(evalRes.status, 200);
    const evalBody = await evalRes.json();
    assert.equal(evalBody.summary.totalCounted, 1);
    const rec = await fetch(`${base}/inventory/reorder-recommendations?onlyNeeded=true`);
    assert.equal(rec.status, 200);
    const recBody = await rec.json();
    assert.ok(Array.isArray(recBody.recommendations));
  });
  it('inbound scorecards, dock-schedule, conflicts & throughput-plan return 200', async () => {
    const [sc, ds, cf, tp] = await Promise.all([
      fetch(`${base}/inbound/scorecards`),
      fetch(`${base}/inbound/dock-schedule`),
      fetch(`${base}/inbound/dock-conflicts?slotMinutes=90`),
      fetch(`${base}/inbound/throughput-plan?rate=65&crews=2`)
    ]);
    assert.equal(sc.status, 200);
    assert.equal(ds.status, 200);
    assert.equal(cf.status, 200);
    assert.equal(tp.status, 200);
    assert.equal((await ds.json()).length, 4);
  });
  it('outbound waves, carrier-sla, labor-forecast & carton-recommendation return 200', async () => {
    const [wv, cs, lf, ct] = await Promise.all([
      fetch(`${base}/outbound/waves?maxWaveOrders=3`),
      fetch(`${base}/outbound/carrier-sla`),
      fetch(`${base}/outbound/labor-forecast`),
      fetch(`${base}/outbound/carton-recommendation?qty=24`)
    ]);
    assert.equal(wv.status, 200);
    assert.equal(cs.status, 200);
    assert.equal(lf.status, 200);
    assert.equal(ct.status, 200);
    const cartonBody = await ct.json();
    assert.equal(cartonBody.carton.code, 'BOX-M');
  });
});
