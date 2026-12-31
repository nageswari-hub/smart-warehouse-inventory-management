export const PO_STATUSES = Object.freeze({
  SCHEDULED: 'scheduled',
  ARRIVED: 'arrived',
  RECEIVING: 'receiving',
  QC_PENDING: 'qc_pending',
  COMPLETED: 'completed'
});

export const ALLOWED_PO_STATUSES = Object.freeze(Object.values(PO_STATUSES));

export const PUTAWAY_STATUSES = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed'
});

export const ALLOWED_PUTAWAY_STATUSES = Object.freeze(Object.values(PUTAWAY_STATUSES));

export const PO_TRANSITIONS = Object.freeze({
  [PO_STATUSES.SCHEDULED]: Object.freeze([PO_STATUSES.ARRIVED]),
  [PO_STATUSES.ARRIVED]: Object.freeze([PO_STATUSES.RECEIVING]),
  [PO_STATUSES.RECEIVING]: Object.freeze([PO_STATUSES.QC_PENDING]),
  [PO_STATUSES.QC_PENDING]: Object.freeze([PO_STATUSES.COMPLETED]),
  [PO_STATUSES.COMPLETED]: Object.freeze([])
});

export const PUTAWAY_TRANSITIONS = Object.freeze({
  [PUTAWAY_STATUSES.PENDING]: Object.freeze([PUTAWAY_STATUSES.IN_PROGRESS]),
  [PUTAWAY_STATUSES.IN_PROGRESS]: Object.freeze([PUTAWAY_STATUSES.COMPLETED]),
  [PUTAWAY_STATUSES.COMPLETED]: Object.freeze([])
});

function createValidationError(message, code = 'INVALID_STATUS_TRANSITION') {
  const err = new Error(message);
  err.status = 400;
  err.code = code;
  return err;
}

export function canTransitionPoStatus(currentStatus, nextStatus, { qcPassed } = {}) {
  const allowedNext = PO_TRANSITIONS[currentStatus];
  if (!allowedNext || !allowedNext.includes(nextStatus)) {
    return false;
  }
  if (
    currentStatus === PO_STATUSES.QC_PENDING &&
    nextStatus === PO_STATUSES.COMPLETED &&
    qcPassed !== true
  ) {
    return false;
  }
  return true;
}

export function validatePoTransition(currentStatus, nextStatus, options = {}) {
  if (!ALLOWED_PO_STATUSES.includes(nextStatus)) {
    throw createValidationError(`Invalid PO status: ${nextStatus}`, 'INVALID_STATUS');
  }
  if (!canTransitionPoStatus(currentStatus, nextStatus, options)) {
    if (
      currentStatus === PO_STATUSES.QC_PENDING &&
      nextStatus === PO_STATUSES.COMPLETED &&
      options.qcPassed !== true
    ) {
      throw createValidationError(
        'Cannot complete purchase order from qc_pending unless QC passes',
        'QC_FAILED'
      );
    }
    throw createValidationError(
      `Invalid PO status transition: ${currentStatus} -> ${nextStatus}`
    );
  }
  return true;
}

export function canTransitionPutAwayStatus(currentStatus, nextStatus) {
  const allowedNext = PUTAWAY_TRANSITIONS[currentStatus];
  return Boolean(allowedNext && allowedNext.includes(nextStatus));
}

export function validatePutAwayTransition(currentStatus, nextStatus) {
  if (!ALLOWED_PUTAWAY_STATUSES.includes(nextStatus)) {
    throw createValidationError(`Invalid put-away status: ${nextStatus}`, 'INVALID_STATUS');
  }
  if (!canTransitionPutAwayStatus(currentStatus, nextStatus)) {
    throw createValidationError(
      `Invalid put-away status transition: ${currentStatus} -> ${nextStatus}`
    );
  }
  return true;
}
