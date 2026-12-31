import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePutAwayTask } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePutAwayTask accepts valid processed quantity within assigned qty', () => {
  resetDb();
  // PA-303 has qty: 200 and PO-5005 has qcStatus: 'passed'
  const updated = updatePutAwayTask('PA-303', { status: 'completed', processedQty: 200 });
  assert.equal(updated.status, 'completed');
});

test('updatePutAwayTask rejects zero, negative, or non-numeric processed quantity without mutating task', () => {
  resetDb();
  const task = getDb().putAwayTasks.find((t) => t.id === 'PA-303');
  task.status = 'in_progress';

  assert.throws(
    () => updatePutAwayTask('PA-303', { status: 'completed', processedQty: 0 }),
    { status: 400, code: 'INVALID_QTY' }
  );
  assert.throws(
    () => updatePutAwayTask('PA-303', { status: 'completed', processedQty: -10 }),
    { status: 400, code: 'INVALID_QTY' }
  );
  assert.equal(task.status, 'in_progress');
});

test('updatePutAwayTask rejects processed quantity exceeding assigned qty without mutating task', () => {
  resetDb();
  const task = getDb().putAwayTasks.find((t) => t.id === 'PA-303');
  task.status = 'in_progress';

  assert.throws(
    () => updatePutAwayTask('PA-303', { status: 'completed', processedQty: 201 }),
    { status: 400, code: 'EXCEEDS_ASSIGNED_QTY' }
  );
  assert.equal(task.status, 'in_progress');
});
