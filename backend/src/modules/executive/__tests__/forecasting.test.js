import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  linearRegression,
  forecastSeries,
  detectAnomalies,
  estimateZoneDaysToFull,
  computeExecutiveHealthScore,
  buildExecutiveForecastReport
} from '../forecasting.js';

describe('executive forecasting engine', () => {
  it('computes accurate linear regression on linear series', () => {
    const res = linearRegression([10, 20, 30, 40]);
    assert.equal(res.slope, 10);
    assert.equal(res.intercept, 10);
    assert.equal(res.rSquared, 1);
  });

  it('generates horizon forecast points with confidence bounds', () => {
    const history = [{ inboundUnits: 100 }, { inboundUnits: 110 }, { inboundUnits: 120 }];
    const result = forecastSeries(history, 'inboundUnits', 5);
    assert.equal(result.points.length, 5);
    assert.ok(result.points[0].upperBound >= result.points[0].projected);
    assert.ok(result.points[0].lowerBound <= result.points[0].projected);
  });

  it('detects statistical spikes via z-score', () => {
    const history = [
      { date: '01-01', inboundUnits: 100 },
      { date: '01-02', inboundUnits: 102 },
      { date: '01-03', inboundUnits: 99 },
      { date: '01-04', inboundUnits: 101 },
      { date: '01-05', inboundUnits: 180 }
    ];
    const anomalies = detectAnomalies(history, 'inboundUnits', 1.5);
    assert.ok(anomalies.length >= 1);
    assert.equal(anomalies[0].direction, 'spike');
  });

  it('estimates zone days to full and risk classification', () => {
    const zones = [
      { id: 'Z-A', name: 'Zone A', capacity: 1000, used: 920 },
      { id: 'Z-B', name: 'Zone B', capacity: 1000, used: 300 }
    ];
    const projections = estimateZoneDaysToFull(zones, 20);
    assert.equal(projections[0].risk, 'critical');
    assert.equal(projections[1].risk, 'low');
  });

  it('computes composite health grade and full forecast report', () => {
    const kpis = { fillRatePct: 97, onTimeShipPct: 96, inventoryAccuracyPct: 99, utilizationPct: 76, exceptionOrders: 0, lowStockCount: 1 };
    const health = computeExecutiveHealthScore(kpis);
    assert.equal(health.grade, 'A');
    const report = buildExecutiveForecastReport(
      kpis,
      [
        { date: '01-01', fillRate: 96, onTimeShip: 95, inboundUnits: 500, outboundUnits: 480 },
        { date: '01-02', fillRate: 97, onTimeShip: 96, inboundUnits: 520, outboundUnits: 490 }
      ],
      [{ id: 'Z-A', name: 'Zone A', capacity: 2000, used: 1200 }]
    );
    assert.equal(report.inboundForecast.points.length, 7);
    assert.equal(report.zoneProjections.length, 1);
  });
});
