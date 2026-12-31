import { Router } from 'express';
import {
  handleListSkus,
  handleCreateSku,
  handleAdjustStock,
  handleGetAlerts,
  handleListBatches,
  handleGetAbcSummary
} from './controller.js';

const router = Router();

router.get('/skus', handleListSkus);
router.post('/skus', handleCreateSku);
router.patch('/skus/:id/adjust', handleAdjustStock);
router.get('/alerts', handleGetAlerts);
router.get('/batches', handleListBatches);
router.get('/abc-summary', handleGetAbcSummary);

export default router;
