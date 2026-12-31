import { Router } from 'express';
import {
  handleGetSummary,
  handleListPurchaseOrders,
  handleCreatePurchaseOrder,
  handleUpdatePurchaseOrderStatus,
  handleReceivePurchaseOrder,
  handleListPutAwayTasks,
  handleUpdatePutAwayTask
} from './controller.js';
import {
  handleGetSupplierScorecards,
  handleGetDockSchedule,
  handleGetDockConflicts,
  handleGetThroughputPlan
} from './scorecardController.js';
const router = Router();
router.get('/summary', handleGetSummary);
router.get('/purchase-orders', handleListPurchaseOrders);
router.post('/purchase-orders', handleCreatePurchaseOrder);
router.patch('/purchase-orders/:id/status', handleUpdatePurchaseOrderStatus);
router.post('/purchase-orders/:id/receive', handleReceivePurchaseOrder);
router.get('/putaway-tasks', handleListPutAwayTasks);
router.patch('/putaway-tasks/:id', handleUpdatePutAwayTask);
router.get('/scorecards', handleGetSupplierScorecards);
router.get('/dock-schedule', handleGetDockSchedule);
router.get('/dock-conflicts', handleGetDockConflicts);
router.get('/throughput-plan', handleGetThroughputPlan);
export default router;
