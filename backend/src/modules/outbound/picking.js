export const ORDER_STATUSES = Object.freeze([
  'pending',
  'picking',
  'packing',
  'ready_to_ship',
  'shipped',
  'exception'
]);

export const ORDER_STATUS_TRANSITIONS = Object.freeze({
  pending: Object.freeze(['picking']),
  picking: Object.freeze(['packing']),
  packing: Object.freeze(['ready_to_ship']),
  ready_to_ship: Object.freeze(['shipped']),
  shipped: Object.freeze([]),
  exception: Object.freeze([])
});

export const DISPATCH_STATUSES = Object.freeze([
  'staged',
  'in_transit',
  'delivered'
]);

export const DISPATCH_STATUS_TRANSITIONS = Object.freeze({
  staged: Object.freeze(['in_transit']),
  in_transit: Object.freeze(['delivered']),
  delivered: Object.freeze([])
});

export function isValidOrderStatus(status) {
  return ORDER_STATUSES.includes(status);
}

export function canTransitionOrderStatus(fromStatus, toStatus) {
  if (!isValidOrderStatus(fromStatus) || !isValidOrderStatus(toStatus)) {
    return false;
  }
  const allowedNext = ORDER_STATUS_TRANSITIONS[fromStatus] || [];
  return allowedNext.includes(toStatus);
}

export function validateOrderTransition(fromStatus, toStatus) {
  if (!isValidOrderStatus(fromStatus)) {
    const err = new Error(`Invalid current order status: ${fromStatus}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (!isValidOrderStatus(toStatus)) {
    const err = new Error(`Invalid order status: ${toStatus}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (!canTransitionOrderStatus(fromStatus, toStatus)) {
    const err = new Error(`Invalid order status transition: ${fromStatus} -> ${toStatus}`);
    err.status = 400;
    err.code = 'INVALID_TRANSITION';
    throw err;
  }
  return true;
}

export function isValidDispatchStatus(status) {
  return DISPATCH_STATUSES.includes(status);
}

export function canTransitionDispatchStatus(fromStatus, toStatus) {
  if (!isValidDispatchStatus(fromStatus) || !isValidDispatchStatus(toStatus)) {
    return false;
  }
  const allowedNext = DISPATCH_STATUS_TRANSITIONS[fromStatus] || [];
  return allowedNext.includes(toStatus);
}

export function validateDispatchTransition(fromStatus, toStatus) {
  if (!isValidDispatchStatus(fromStatus)) {
    const err = new Error(`Invalid current dispatch status: ${fromStatus}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (!isValidDispatchStatus(toStatus)) {
    const err = new Error(`Invalid dispatch status: ${toStatus}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (!canTransitionDispatchStatus(fromStatus, toStatus)) {
    const err = new Error(`Invalid dispatch status transition: ${fromStatus} -> ${toStatus}`);
    err.status = 400;
    err.code = 'INVALID_TRANSITION';
    throw err;
  }
  return true;
}
