import { Router } from 'express';
import {
  handleGetSummary,
  handleGetTrends,
  handleGetZones,
  handleGetActivity,
  handleExportCsv
} from './controller.js';

const router = Router();

router.get('/summary', handleGetSummary);
router.get('/trends', handleGetTrends);
router.get('/zones', handleGetZones);
router.get('/activity', handleGetActivity);
router.get('/export', handleExportCsv);

export default router;
