import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePutAwayTask } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePutAwayTask rejects updates to an already completed task without mutating it', () => {
  resetDb();
  const db = getDb();
  // PA-304 is seeded with status: 'completed'
  const task = db.putAwayTasks.find((t) => t.id === 'PA-304');
  const snapshot = { ...task };

  assert.throws(
    () => updatePutAwayTask('PA-304', { status: 'in_progress' }),
    { status: 400, code: 'TASK_ALREADY_COMPLETED' }
  );

  assert.deepEqual(task, snapshot);
});
