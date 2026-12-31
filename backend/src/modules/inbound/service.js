import { getDb, saveDb, nextId, appendAudit } from '../../db/store.js';
import { validatePoTransition } from './dock.js';

const ALLOWED_STATUSES = ['scheduled', 'arrived', 'receiving', 'qc_pending', 'completed'];

export function getInboundSummary() {
  const db = getDb();
  const pos = Array.isArray(db?.purchaseOrders) ? db.purchaseOrders : [];

  const openPOs = pos.filter((p) => p.status !== 'completed').length;
  const arrivingCount = pos.filter((p) => p.status === 'arrived').length;
  const qcPending = pos.filter((p) => p.status === 'qc_pending').length;

  const totalExpected = pos.reduce((sum, p) => sum + (Number(p.expectedQty) || 0), 0);
  const receivedUnits = pos.reduce((sum, p) => sum + (Number(p.receivedQty) || 0), 0);

  const accuracy = totalExpected > 0
    ? Number(Math.min(100, (receivedUnits / totalExpected) * 100).toFixed(1))
    : 0;

  const dockToStockDurations = pos
    .map((p) => {
      const start = p.arrivedAt ? Date.parse(p.arrivedAt) : NaN;
      const end = p.completedAt || p.stockedAt ? Date.parse(p.completedAt || p.stockedAt) : NaN;
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
        return (end - start) / (1000 * 60 * 60);
      }
      return null;
    })
    .filter((hours) => hours !== null);

  const avgDockToStock = dockToStockDurations.length > 0
    ? Number((dockToStockDurations.reduce((sum, h) => sum + h, 0) / dockToStockDurations.length).toFixed(1))
    : null;

  return {
    openPOs,
    arrivingCount,
    qcPending,
    receivedUnits,
    accuracy,
    avgDockToStock
  };
}

export function listPurchaseOrders({ status = '', search = '' } = {}) {
  const db = getDb();
  let items = db.purchaseOrders.map((po) => {
    const sku = db.skus.find((s) => s.id === po.skuId);
    const completionPct = po.expectedQty ? Math.round((po.receivedQty / po.expectedQty) * 100) : 0;
    return { ...po, skuName: sku?.name || po.skuId, completionPct };
  });
  if (status) items = items.filter((p) => p.status === status);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.skuId.toLowerCase().includes(q) ||
        p.dockDoor.toLowerCase().includes(q)
    );
  }
  return items;
}

export function createPurchaseOrder(payload) {
  const db = getDb();
  const supplier = typeof payload?.supplier === 'string' ? payload.supplier.trim() : '';
  const skuId = typeof payload?.skuId === 'string' ? payload.skuId.trim() : '';
  const expectedQty = Number(payload?.expectedQty);

  if (!supplier || !skuId || !Number.isFinite(expectedQty) || expectedQty <= 0) {
    const err = new Error('Valid supplier, skuId, and positive expectedQty are required');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }
  const poId = typeof payload?.id === 'string' && payload.id.trim()
    ? payload.id.trim()
    : nextId('PO');

  if (db.purchaseOrders.some((p) => p.id.toLowerCase() === poId.toLowerCase())) {
    const err = new Error(`Purchase order ${poId} already exists`);
    err.status = 409;
    err.code = 'DUPLICATE_PO';
    throw err;
  }

  const sku = db.skus.find((s) => s.id === skuId);
  const po = {
    id: poId,
    supplier,
    dockDoor: payload.dockDoor || 'DOCK-1',
    eta: payload.eta || new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
    status: 'scheduled',
    expectedQty,
    receivedQty: 0,
    qcStatus: 'pending',
    skuId,
    unitCost: sku?.unitCost ?? Number(payload.unitCost || 0),
    createdAt: new Date().toISOString().slice(0, 10)
  };
  db.purchaseOrders.unshift(po);
  saveDb(db);
  appendAudit('inbound', 'PO_CREATED', `Created ${po.id} from ${po.supplier} (${po.expectedQty} units of ${po.skuId})`);
  return { ...po, skuName: sku?.name || po.skuId, completionPct: 0 };
}

export function updatePurchaseOrderStatus(poId, { status, qcStatus } = {}) {
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === poId);
  if (!po) {
    const err = new Error(`Purchase order ${poId} not found`);
    err.status = 404;
    err.code = 'PO_NOT_FOUND';
    throw err;
  }
  if (status) {
    if (status !== po.status) {
      const effectiveQcStatus = qcStatus || po.qcStatus;
      validatePoTransition(po.status, status, {
        qcPassed: effectiveQcStatus === 'passed'
      });
    }
    po.status = status;
  }
  if (qcStatus) po.qcStatus = qcStatus;
  if (po.status === 'completed' && po.qcStatus === 'pending') {
    po.qcStatus = 'passed';
  }
  saveDb(db);
  appendAudit('inbound', 'PO_STATUS_UPDATED', `${po.id} moved to ${po.status}`);
  return po;
}

export function receivePurchaseOrder(poId, { quantity, assignee = 'Dock Crew A' } = {}) {
  const db = getDb();
  const po = db.purchaseOrders.find((p) => p.id === poId);
  if (!po) {
    const err = new Error(`Purchase order ${poId} not found`);
    err.status = 404;
    err.code = 'PO_NOT_FOUND';
    throw err;
  }
  if (!['arrived', 'receiving'].includes(po.status)) {
    const err = new Error(`Purchase order ${poId} cannot be received while in status '${po.status}'`);
    err.status = 400;
    err.code = 'INVALID_RECEIVING_STATUS';
    throw err;
  }
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    const err = new Error('Receive quantity must be a positive number');
    err.status = 400;
    err.code = 'INVALID_QTY';
    throw err;
  }
  const remainingQty = Math.max(0, po.expectedQty - po.receivedQty);
  if (qty > remainingQty) {
    const err = new Error(`Receive quantity (${qty}) exceeds remaining ordered quantity (${remainingQty})`);
    err.status = 400;
    err.code = 'EXCEEDS_REMAINING_QTY';
    throw err;
  }
  const sku = db.skus.find((s) => s.id === po.skuId);
  if (!sku) {
    const err = new Error(`SKU ${po.skuId} not found`);
    err.status = 400;
    err.code = 'SKU_NOT_FOUND';
    throw err;
  }
  po.receivedQty = po.receivedQty + qty;
  po.status = po.receivedQty >= po.expectedQty ? 'qc_pending' : 'receiving';

  sku.onHand += qty;
  sku.daysSinceLastMove = 0;

  const task = {
    id: nextId('PA'),
    poId: po.id,
    skuId: po.skuId,
    qty,
    targetBin: sku?.bin || 'C-01-01',
    assignee,
    status: 'pending',
    startedAt: new Date().toISOString()
  };
  db.putAwayTasks.unshift(task);

  saveDb(db);
  appendAudit('inbound', 'PO_RECEIVED', `Received ${qty} units on ${po.id} for ${po.skuId}; put-away ${task.id} queued`);
  return { purchaseOrder: po, putAwayTask: task };
}

export function listPutAwayTasks() {
  const db = getDb();
  return db.putAwayTasks.map((t) => {
    const sku = db.skus.find((s) => s.id === t.skuId);
    return { ...t, skuName: sku?.name || t.skuId };
  });
}

export function updatePutAwayTask(taskId, { status, processedQty, quantity } = {}) {
  const db = getDb();
  const task = db.putAwayTasks.find((t) => t.id === taskId);
  if (!task) {
    const err = new Error(`Put-away task ${taskId} not found`);
    err.status = 404;
    err.code = 'TASK_NOT_FOUND';
    throw err;
  }
  if (task.status === 'completed') {
    const err = new Error(`Put-away task ${taskId} is already completed and cannot be updated`);
    err.status = 400;
    err.code = 'TASK_ALREADY_COMPLETED';
    throw err;
  }
  const rawQty = processedQty !== undefined ? processedQty : quantity;
  if (rawQty !== undefined) {
    const qty = Number(rawQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      const err = new Error('Processed quantity must be a positive number');
      err.status = 400;
      err.code = 'INVALID_QTY';
      throw err;
    }
    if (qty > task.qty) {
      const err = new Error(`Processed quantity (${qty}) exceeds assigned put-away quantity (${task.qty})`);
      err.status = 400;
      err.code = 'EXCEEDS_ASSIGNED_QTY';
      throw err;
    }
  }
  if (!['pending', 'in_progress', 'completed'].includes(status)) {
    const err = new Error(`Invalid task status: ${status}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (status === 'completed') {
    if (!String(task.targetBin || '').trim()) {
      const err = new Error('Destination bin (targetBin) is required to complete put-away task');
      err.status = 400;
      err.code = 'MISSING_TARGET_BIN';
      throw err;
    }
    const po = db.purchaseOrders.find((p) => p.id === task.poId);
    if (po && (po.status === 'qc_pending' || po.qcStatus !== 'passed')) {
      const err = new Error(`Cannot complete put-away ${task.id} until purchase order ${po.id} passes QC`);
      err.status = 400;
      err.code = 'QC_NOT_PASSED';
      throw err;
    }
  }
  task.status = status;
  if (status === 'in_progress' && !task.startedAt) {
    task.startedAt = new Date().toISOString();
  }
  saveDb(db);
  appendAudit('inbound', 'PUTAWAY_UPDATED', `Put-away ${task.id} marked ${status}`);
  return task;
}
