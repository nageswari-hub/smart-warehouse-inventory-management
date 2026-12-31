import { Router } from 'express';
import {
  handleGetSummary,
  handleGetTrends,
  handleGetZones,
  handleGetActivity,
  handleExportCsv
} from './controller.js';

import { validateTrendsQuery } from './validators.js';

const router = Router();

router.get('/summary', handleGetSummary);
router.get('/trends', validateTrendsQuery, handleGetTrends);
router.get('/zones', handleGetZones);
router.get('/activity', handleGetActivity);
router.get('/export', handleExportCsv);

export default router;
