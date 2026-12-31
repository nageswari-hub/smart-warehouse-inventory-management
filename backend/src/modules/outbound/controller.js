import {
  getOutboundSummary,
  listSalesOrders,
  createSalesOrder,
  updateOrderStatus,
  listDispatches,
  updateDispatchStatus
} from './service.js';

function forwardError(err, next) {
  if (!err.status) {
    err.status = 500;
  }
  if (!err.code) {
    err.code = err.status === 404 ? 'NOT_FOUND' : err.status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR';
  }
  next(err);
}

export function getSummary(_req, res, next) {
  try {
    res.json(getOutboundSummary());
  } catch (err) {
    forwardError(err, next);
  }
}

export function getOrders(req, res, next) {
  try {
    res.json(listSalesOrders(req.query));
  } catch (err) {
    forwardError(err, next);
  }
}

export function postOrder(req, res, next) {
  try {
    res.status(201).json(createSalesOrder(req.body));
  } catch (err) {
    forwardError(err, next);
  }
}

export function patchOrderStatus(req, res, next) {
  try {
    res.json(updateOrderStatus(req.params.id, req.body));
  } catch (err) {
    forwardError(err, next);
  }
}

export function getDispatches(req, res, next) {
  try {
    res.json(listDispatches(req.query));
  } catch (err) {
    forwardError(err, next);
  }
}

export function patchDispatchStatus(req, res, next) {
  try {
    res.json(updateDispatchStatus(req.params.id, req.body));
  } catch (err) {
    forwardError(err, next);
  }
}
