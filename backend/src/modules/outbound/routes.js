import { Router } from 'express';
import {
  getOutboundSummary,
  listSalesOrders,
  createSalesOrder,
  updateOrderStatus,
  listDispatches,
  updateDispatchStatus
} from './service.js';

const router = Router();

router.get('/summary', (_req, res) => {
  res.json(getOutboundSummary());
});

router.get('/orders', (req, res) => {
  res.json(listSalesOrders(req.query));
});

router.post('/orders', (req, res, next) => {
  try {
    res.status(201).json(createSalesOrder(req.body));
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', (req, res, next) => {
  try {
    res.json(updateOrderStatus(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.get('/dispatches', (req, res) => {
  res.json(listDispatches(req.query));
});

router.patch('/dispatches/:id/status', (req, res, next) => {
  try {
    res.json(updateDispatchStatus(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
});

export default router;
