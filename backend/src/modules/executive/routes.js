import { Router } from 'express';
import {
  handleGetSummary,
  handleGetTrends,
  handleGetZones,
  handleGetActivity,
  handleExportCsv
} from './controller.js';
import { validateTrendsQuery } from './validators.js';
import {
  handleGetForecast,
  handleGetHealthScore,
  handleGetAnomalies,
  handleGetCapacityRunway
} from './analyticsController.js';
const router = Router();
router.get('/summary', handleGetSummary);
router.get('/trends', validateTrendsQuery, handleGetTrends);
router.get('/zones', handleGetZones);
router.get('/activity', handleGetActivity);
router.get('/export', handleExportCsv);
router.get('/forecast', handleGetForecast);
router.get('/health-score', handleGetHealthScore);
router.get('/anomalies', handleGetAnomalies);
router.get('/capacity-runway', handleGetCapacityRunway);
export default router;
