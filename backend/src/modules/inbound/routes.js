import { Router } from 'express';
import {
  getInboundSummary,
  listPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receivePurchaseOrder,
  listPutAwayTasks,
  updatePutAwayTask
} from './service.js';

const router = Router();

router.get('/summary', (_req, res) => {
  res.json(getInboundSummary());
});

router.get('/purchase-orders', (req, res) => {
  res.json(listPurchaseOrders(req.query));
});

router.post('/purchase-orders', (req, res, next) => {
  try {
    res.status(201).json(createPurchaseOrder(req.body));
  } catch (err) {
    next(err);
  }
});

router.patch('/purchase-orders/:id/status', (req, res, next) => {
  try {
    res.json(updatePurchaseOrderStatus(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.post('/purchase-orders/:id/receive', (req, res, next) => {
  try {
    res.status(201).json(receivePurchaseOrder(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.get('/putaway-tasks', (_req, res) => {
  res.json(listPutAwayTasks());
});

router.patch('/putaway-tasks/:id', (req, res, next) => {
  try {
    res.json(updatePutAwayTask(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

export default router;
