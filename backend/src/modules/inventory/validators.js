function checkErrors(errors) {
  const fields = Object.keys(errors);
  if (!fields.length) return;

  // The shared error handler only serializes the code and message.
  const message = fields.map((field) => field + ' ' + errors[field]).join('; ');
  const error = new Error(message);
  error.status = 400;
  error.code = fields.length === 1 && fields[0] === 'delta' ? 'INVALID_DELTA' : 'VALIDATION_ERROR';
  error.errors = errors;
  throw error;
}

function requirePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    checkErrors({ payload: 'must be an object' });
  }
}

function readText(value, field, errors) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) errors[field] = 'must be a non-empty string';
  return text;
}

function readNumber(value, field, errors, minimum) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (!Number.isFinite(number)) {
    errors[field] = 'must be a finite number';
  } else if (minimum !== undefined && number < minimum) {
    errors[field] = 'must be at least ' + minimum;
  }
  return number;
}

const skuMinimums = {
  onHand: 0,
  reserved: 0,
  unitCost: 0,
  reorderPoint: 1,
  maxCapacity: 10,
  velocity30d: 0
};

export function validateSkuPayload(payload) {
  requirePayload(payload);
  const errors = {};
  const sku = {
    name: readText(payload.name, 'name', errors),
    category: readText(payload.category, 'category', errors)
  };

  // Leave omitted optional fields to the creation service's defaults.
  for (const field of ['id', 'zoneId', 'bin']) {
    if (payload[field] !== undefined) sku[field] = readText(payload[field], field, errors);
  }
  for (const [field, minimum] of Object.entries(skuMinimums)) {
    if (payload[field] !== undefined) {
      sku[field] = readNumber(payload[field], field, errors, minimum);
    }
  }
  if (payload.abcClass !== undefined) {
    sku.abcClass = readText(payload.abcClass, 'abcClass', errors).toUpperCase();
    if (!['A', 'B', 'C'].includes(sku.abcClass)) errors.abcClass = 'must be A, B or C';
  }

  checkErrors(errors);
  return sku;
}

export function validateStockAdjustment(payload) {
  requirePayload(payload);
  const errors = {};
  const delta = readNumber(payload.delta, 'delta', errors);
  if (delta === 0) errors.delta = 'must be non-zero';
  const reason = payload.reason === undefined
    ? 'Manual adjustment'
    : readText(payload.reason, 'reason', errors);

  checkErrors(errors);
  return { delta, reason };
}
