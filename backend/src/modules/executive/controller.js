import {
  getExecutiveSummary,
  getKpiTrends,
  getZoneMetrics,
  getRecentActivity,
  generateExecutiveCsv
} from './service.js';

export function handleGetSummary(_req, res, next) {
  try {
    res.status(200).json(getExecutiveSummary());
  } catch (err) {
    next(err);
  }
}

export function handleGetTrends(req, res, next) {
  try {
    res.status(200).json(getKpiTrends(req.query.days));
  } catch (err) {
    next(err);
  }
}

export function handleGetZones(req, res, next) {
  try {
    let zones = getZoneMetrics();
    if (req.query.sortBy === 'utilization') {
      zones = [...zones].sort((a, b) => b.utilizationPct - a.utilizationPct);
    }
    res.status(200).json(zones);
  } catch (err) {
    next(err);
  }
}

export function handleGetActivity(req, res, next) {
  try {
    const { limit, module } = req.query;
    res.status(200).json(getRecentActivity(limit, module));
  } catch (err) {
    next(err);
  }
}

export function handleExportCsv(_req, res, next) {
  try {
    const csv = generateExecutiveCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="executive-warehouse-summary.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}
