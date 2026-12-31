import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PO_STATUSES,
  PUTAWAY_STATUSES,
  canTransitionPoStatus,
  validatePoTransition,
  canTransitionPutAwayStatus,
  validatePutAwayTransition
} from './dock.js';

test('PO valid transitions are accepted', () => {
  assert.equal(canTransitionPoStatus(PO_STATUSES.SCHEDULED, PO_STATUSES.ARRIVED), true);
  assert.equal(canTransitionPoStatus(PO_STATUSES.ARRIVED, PO_STATUSES.RECEIVING), true);
  assert.equal(canTransitionPoStatus(PO_STATUSES.RECEIVING, PO_STATUSES.QC_PENDING), true);
  assert.equal(
    canTransitionPoStatus(PO_STATUSES.QC_PENDING, PO_STATUSES.COMPLETED, { qcPassed: true }),
    true
  );
  assert.equal(
    validatePoTransition(PO_STATUSES.QC_PENDING, PO_STATUSES.COMPLETED, { qcPassed: true }),
    true
  );
});

test('PO invalid transitions and QC failure are rejected', () => {
  assert.equal(canTransitionPoStatus(PO_STATUSES.SCHEDULED, PO_STATUSES.COMPLETED), false);
  assert.equal(
    canTransitionPoStatus(PO_STATUSES.QC_PENDING, PO_STATUSES.COMPLETED, { qcPassed: false }),
    false
  );
  assert.throws(
    () => validatePoTransition(PO_STATUSES.QC_PENDING, PO_STATUSES.COMPLETED, { qcPassed: false }),
    { code: 'QC_FAILED', status: 400 }
  );
  assert.throws(
    () => validatePoTransition(PO_STATUSES.SCHEDULED, PO_STATUSES.RECEIVING),
    { code: 'INVALID_STATUS_TRANSITION', status: 400 }
  );
});

test('Put-away valid and invalid transitions', () => {
  assert.equal(
    canTransitionPutAwayStatus(PUTAWAY_STATUSES.PENDING, PUTAWAY_STATUSES.IN_PROGRESS),
    true
  );
  assert.equal(
    canTransitionPutAwayStatus(PUTAWAY_STATUSES.IN_PROGRESS, PUTAWAY_STATUSES.COMPLETED),
    true
  );
  assert.equal(
    canTransitionPutAwayStatus(PUTAWAY_STATUSES.PENDING, PUTAWAY_STATUSES.COMPLETED),
    false
  );
  assert.throws(
    () => validatePutAwayTransition(PUTAWAY_STATUSES.PENDING, PUTAWAY_STATUSES.COMPLETED),
    { code: 'INVALID_STATUS_TRANSITION', status: 400 }
  );
});
