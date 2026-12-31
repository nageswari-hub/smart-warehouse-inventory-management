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

export function handleGetZones(_req, res) {
  res.json(getZoneMetrics());
}

export function handleGetActivity(req, res) {
  res.json(getRecentActivity(req.query.limit));
}

export function handleExportCsv(_req, res) {
  const csv = generateExecutiveCsv();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="executive-warehouse-summary.csv"');
  res.send(csv);
}
