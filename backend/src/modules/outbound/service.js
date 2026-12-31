import { getDb, saveDb, nextId, appendAudit } from '../../db/store.js';

const ALLOWED_STATUSES = ['pending', 'picking', 'packing', 'ready_to_ship', 'shipped', 'exception'];

export function getOutboundSummary() {
  const db = getDb();
  const orders = db.salesOrders;
  const counts = {
    pending: 0,
    picking: 0,
    packing: 0,
    ready_to_ship: 0,
    shipped: 0,
    exception: 0
  };
  let totalValue = 0;
  let slaAtRisk = 0;
  const now = Date.now();

  for (const o of orders) {
    counts[o.status] = (counts[o.status] || 0) + 1;
    totalValue += o.value || 0;
    if (o.status !== 'shipped' && new Date(o.slaCutoff).getTime() - now < 3 * 3600 * 1000) {
      slaAtRisk += 1;
    }
  }

  return {
    totalOrders: orders.length,
    ...counts,
    totalValue: Math.round(totalValue),
    slaAtRisk,
    activeDispatches: db.dispatches.filter((d) => d.status !== 'delivered').length
  };
}

export function listSalesOrders({ status = '', priority = '', search = '' } = {}) {
  const db = getDb();
  let items = db.salesOrders.map((o) => {
    const sku = db.skus.find((s) => s.id === o.skuId);
    return { ...o, skuName: sku?.name || o.skuId };
  });
  if (status) items = items.filter((o) => o.status === status);
  if (priority) items = items.filter((o) => o.priority === priority);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.carrier.toLowerCase().includes(q) ||
        (o.skuId || '').toLowerCase().includes(q)
    );
  }
  return items;
}

export function createSalesOrder(payload) {
  const db = getDb();
  if (!payload?.customer || !payload?.skuId || !payload?.qty) {
    const err = new Error('customer, skuId, and qty are required');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }
  const qty = Math.max(1, Number(payload.qty));
  const sku = db.skus.find((s) => s.id === payload.skuId);
  const available = sku ? sku.onHand - sku.reserved : 0;
  const isShort = !sku || available < qty;

  if (sku && !isShort) {
    sku.reserved += qty;
  }

  const order = {
    id: nextId('SO'),
    customer: String(payload.customer).trim(),
    priority: ['urgent', 'high', 'normal'].includes(payload.priority) ? payload.priority : 'normal',
    channel: payload.channel || 'B2B',
    status: isShort ? 'exception' : 'pending',
    carrier: payload.carrier || 'FedEx Ground',
    slaCutoff: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    itemsCount: qty,
    value: Math.round((sku?.unitCost || 50) * qty),
    picker: null,
    skuId: payload.skuId,
    qty,
    note: isShort ? `Short stock (${available} available, ${qty} needed)` : undefined
  };

  db.salesOrders.unshift(order);
  saveDb(db);
  appendAudit(
    'outbound',
    isShort ? 'ORDER_EXCEPTION' : 'ORDER_CREATED',
    `${order.id} for ${order.customer} (${qty} x ${order.skuId}) -> ${order.status}`
  );
  return { ...order, skuName: sku?.name || order.skuId };
}

export function updateOrderStatus(orderId, { status, picker } = {}) {
  const db = getDb();
  const order = db.salesOrders.find((o) => o.id === orderId);
  if (!order) {
    const err = new Error(`Order ${orderId} not found`);
    err.status = 404;
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    const err = new Error(`Invalid order status: ${status}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }

  const prevStatus = order.status;
  order.status = status;
  if (picker) order.picker = picker;
  if (status === 'picking' && !order.picker) order.picker = 'Auto-Assigned';

  let dispatch = null;
  if (status === 'shipped' && prevStatus !== 'shipped') {
    const sku = db.skus.find((s) => s.id === order.skuId);
    if (sku) {
      sku.reserved = Math.max(0, sku.reserved - order.qty);
      sku.onHand = Math.max(0, sku.onHand - order.qty);
      sku.daysSinceLastMove = 0;
    }
    const existing = db.dispatches.find((d) => d.orderId === order.id);
    if (!existing) {
      dispatch = {
        id: nextId('DSP'),
        orderId: order.id,
        carrier: order.carrier,
        trackingNo: `${order.carrier.slice(0, 2).toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`,
        dockDoor: 'OUT-1',
        status: 'in_transit',
        scheduledAt: new Date().toISOString()
      };
      db.dispatches.unshift(dispatch);
    }
  }

  saveDb(db);
  appendAudit('outbound', 'ORDER_STATUS_UPDATED', `${order.id} moved ${prevStatus} -> ${status}`);
  return { order, dispatch };
}

export function listDispatches() {
  const db = getDb();
  return db.dispatches.map((d) => {
    const order = db.salesOrders.find((o) => o.id === d.orderId);
    return { ...d, customer: order?.customer || 'Unknown' };
  });
}

export function updateDispatchStatus(dispatchId, { status } = {}) {
  const db = getDb();
  const dispatch = db.dispatches.find((d) => d.id === dispatchId);
  if (!dispatch) {
    const err = new Error(`Dispatch ${dispatchId} not found`);
    err.status = 404;
    err.code = 'DISPATCH_NOT_FOUND';
    throw err;
  }
  if (!['staged', 'in_transit', 'delivered'].includes(status)) {
    const err = new Error(`Invalid dispatch status: ${status}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  dispatch.status = status;
  saveDb(db);
  appendAudit('outbound', 'DISPATCH_UPDATED', `${dispatch.id} marked ${status}`);
  return dispatch;
}
