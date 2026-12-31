import {
  getExecutiveSummary,
  getKpiTrends,
  getZoneMetrics,
  getRecentActivity,
  generateExecutiveCsv
} from './service.js';

export function handleGetSummary(_req, res) {
  const payload = getExecutiveSummary();
  res.status(200).json(payload);
}

export function handleGetTrends(req, res) {
  res.json(getKpiTrends(req.query.days));
}

export function handleGetZones(req, res) {
  let zones = getZoneMetrics();
  if (req.query.sortBy === 'utilization') {
    zones = [...zones].sort((a, b) => b.utilizationPct - a.utilizationPct);
  }
  res.status(200).json(zones);
}

export function handleGetActivity(req, res) {
  const { limit, module } = req.query;
  res.status(200).json(getRecentActivity(limit, module));
}

export function handleExportCsv(_req, res) {
  const csv = generateExecutiveCsv();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="executive-warehouse-summary.csv"');
  res.send(csv);
}
