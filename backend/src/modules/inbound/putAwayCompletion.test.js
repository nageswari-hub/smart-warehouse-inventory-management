import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePutAwayTask } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePutAwayTask completes a task when targetBin is present', () => {
  resetDb();
  const updated = updatePutAwayTask('PA-301', { status: 'completed' });
  assert.equal(updated.status, 'completed');
  assert.equal(updated.targetBin, 'C-04-12');
});

test('updatePutAwayTask rejects completion when targetBin is missing or blank and leaves task unchanged', () => {
  resetDb();
  const db = getDb();
  const task = db.putAwayTasks.find((t) => t.id === 'PA-302');
  const originalStatus = task.status;

  task.targetBin = '   ';
  assert.throws(
    () => updatePutAwayTask('PA-302', { status: 'completed' }),
    { status: 400, code: 'MISSING_TARGET_BIN' }
  );
  assert.equal(task.status, originalStatus);

  task.targetBin = '';
  assert.throws(
    () => updatePutAwayTask('PA-302', { status: 'completed' }),
    { status: 400, code: 'MISSING_TARGET_BIN' }
  );
  assert.equal(task.status, originalStatus);
});
