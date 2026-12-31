import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePutAwayTask } from './service.js';
import { getDb, resetDb } from '../../db/store.js';

test('updatePutAwayTask rejects repeated completion requests without modifying inventory or task data', () => {
  resetDb();
  const db = getDb();
  const task = db.putAwayTasks.find((t) => t.id === 'PA-303');
  task.status = 'in_progress';
  const sku = db.skus.find((s) => s.id === task.skuId);
  const initialOnHand = sku.onHand;

  const first = updatePutAwayTask('PA-303', { status: 'completed' });
  assert.equal(first.status, 'completed');

  assert.throws(
    () => updatePutAwayTask('PA-303', { status: 'completed' }),
    { status: 400, code: 'TASK_ALREADY_COMPLETED' }
  );

  assert.equal(task.status, 'completed');
  assert.equal(sku.onHand, initialOnHand);
});
