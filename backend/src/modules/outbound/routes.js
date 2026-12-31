import { Router } from 'express';
import {
  getSummary,
  getOrders,
  postOrder,
  patchOrderStatus,
  getDispatches,
  patchDispatchStatus
} from './controller.js';
import {
  handleGetPickWaves,
  handleGetCarrierSla,
  handleGetLaborForecast,
  handleRecommendCarton
} from './waveController.js';
const router = Router();
router.get('/summary', getSummary);
router.get('/orders', getOrders);
router.post('/orders', postOrder);
router.patch('/orders/:id/status', patchOrderStatus);
router.get('/dispatches', getDispatches);
router.patch('/dispatches/:id/status', patchDispatchStatus);
router.get('/waves', handleGetPickWaves);
router.get('/carrier-sla', handleGetCarrierSla);
router.get('/labor-forecast', handleGetLaborForecast);
router.get('/carton-recommendation', handleRecommendCarton);
export default router;
