export const VALID_PRIORITIES = Object.freeze(['urgent', 'high', 'normal']);

function createValidationError(message, code = 'VALIDATION_ERROR', status = 400) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export function validateSalesOrderInput(payload) {
  const customer = typeof payload?.customer === 'string' ? payload.customer.trim() : '';
  const skuId = typeof payload?.skuId === 'string' ? payload.skuId.trim() : '';

  if (!customer || !skuId || payload?.qty === undefined || payload?.qty === null || payload?.qty === '') {
    throw createValidationError('customer, skuId, and qty are required');
  }

  const qty = Number(payload.qty);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw createValidationError('qty must be a positive number', 'INVALID_QUANTITY');
  }

  const rawPriority = payload.priority;
  const priority =
    rawPriority === undefined || rawPriority === null || rawPriority === '' ? 'normal' : rawPriority;
  if (!VALID_PRIORITIES.includes(priority)) {
    throw createValidationError(
      `priority must be one of: ${VALID_PRIORITIES.join(', ')}`,
      'INVALID_PRIORITY'
    );
  }

  return { customer, skuId, qty, priority };
}
