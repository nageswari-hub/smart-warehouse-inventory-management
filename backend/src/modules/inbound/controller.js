import {
  getInboundSummary,
  listPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  receivePurchaseOrder,
  listPutAwayTasks,
  updatePutAwayTask
} from './service.js';

export function handleGetSummary(_req, res) {
  res.json(getInboundSummary());
}

export function handleListPurchaseOrders(req, res) {
  res.json(listPurchaseOrders(req.query));
}

export function handleCreatePurchaseOrder(req, res, next) {
  try {
    res.status(201).json(createPurchaseOrder(req.body));
  } catch (err) {
    next(err);
  }
}

export function handleUpdatePurchaseOrderStatus(req, res, next) {
  try {
    res.json(updatePurchaseOrderStatus(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

export function handleReceivePurchaseOrder(req, res, next) {
  try {
    res.status(201).json(receivePurchaseOrder(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}

export function handleListPutAwayTasks(_req, res) {
  res.json(listPutAwayTasks());
}

export function handleUpdatePutAwayTask(req, res, next) {
  try {
    res.json(updatePutAwayTask(req.params.id, req.body));
  } catch (err) {
    next(err);
  }
}
