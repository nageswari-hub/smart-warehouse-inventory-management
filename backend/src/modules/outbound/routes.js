import { Router } from 'express';
import {
  getSummary,
  getOrders,
  postOrder,
  patchOrderStatus,
  getDispatches,
  patchDispatchStatus
} from './controller.js';

const router = Router();

router.get('/summary', getSummary);
router.get('/orders', getOrders);
router.post('/orders', postOrder);
router.patch('/orders/:id/status', patchOrderStatus);
router.get('/dispatches', getDispatches);
router.patch('/dispatches/:id/status', patchDispatchStatus);

export default router;
