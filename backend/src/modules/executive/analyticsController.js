import { getExecutiveSummary, getKpiTrends, getZoneMetrics } from './service.js';
import {
  buildExecutiveForecastReport,
  computeExecutiveHealthScore,
  detectAnomalies,
  estimateZoneDaysToFull
} from './forecasting.js';
export function handleGetForecast(req, res, next) {
  try {
    const days = Number(req.query.days) || 14;
    const { kpis } = getExecutiveSummary();
    const trends = getKpiTrends(days);
    const zones = getZoneMetrics();
    res.status(200).json(buildExecutiveForecastReport(kpis, trends, zones));
  } catch (err) {
    next(err);
  }
}
export function handleGetHealthScore(_req, res, next) {
  try {
    const { kpis } = getExecutiveSummary();
    res.status(200).json(computeExecutiveHealthScore(kpis));
  } catch (err) {
    next(err);
  }
}
export function handleGetAnomalies(req, res, next) {
  try {
    const days = Number(req.query.days) || 14;
    const threshold = Number(req.query.threshold) || 1.65;
    const trends = getKpiTrends(days);
    const anomalies = [
      ...detectAnomalies(trends, 'fillRate', threshold),
      ...detectAnomalies(trends, 'onTimeShip', threshold),
      ...detectAnomalies(trends, 'inboundUnits', threshold),
      ...detectAnomalies(trends, 'outboundUnits', threshold)
    ];
    res.status(200).json({ count: anomalies.length, anomalies });
  } catch (err) {
    next(err);
  }
}
export function handleGetCapacityRunway(req, res, next) {
  try {
    const inflow = Number(req.query.dailyInflow) || 25;
    const zones = getZoneMetrics();
    res.status(200).json(estimateZoneDaysToFull(zones, inflow));
  } catch (err) {
    next(err);
  }
}
