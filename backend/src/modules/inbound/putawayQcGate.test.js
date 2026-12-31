import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePutAwayTask } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePutAwayTask rejects completion when associated PO is qc_pending or QC has not passed', () => {
  resetDb();
  const db = getDb();
  // PA-302 is linked to PO-5004 (status: 'qc_pending', qcStatus: 'pending')
  const task = db.putAwayTasks.find((t) => t.id === 'PA-302');
  const originalStatus = task.status;

  assert.throws(
    () => updatePutAwayTask('PA-302', { status: 'completed' }),
    { status: 400, code: 'QC_NOT_PASSED' }
  );

  assert.equal(task.status, originalStatus);
});

test('updatePutAwayTask allows completion when associated PO has passed QC', () => {
  resetDb();
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === 'PO-5004');
  po.status = 'completed';
  po.qcStatus = 'passed';

  const updated = updatePutAwayTask('PA-302', { status: 'completed' });
  assert.equal(updated.status, 'completed');
});
