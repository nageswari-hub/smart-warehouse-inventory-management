import { getDb, saveDb, nextId, appendAudit } from '../../db/store.js';
import { validateSalesOrderInput } from './validators.js';
import { reserveStockForOrder } from './reservation.js';
import { generateDispatchForOrder } from './dispatch.js';
import { validateOrderTransition, isValidDispatchStatus } from './picking.js';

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
  const now = Date.now();
  let items = db.salesOrders.map((o) => {
    const sku = db.skus.find((s) => s.id === o.skuId);
    const slaAtRisk = o.status !== 'shipped' && new Date(o.slaCutoff).getTime() - now < 3 * 3600 * 1000;
    return { ...o, skuName: sku?.name || o.skuId, slaAtRisk };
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
  const { customer, skuId, qty, priority } = validateSalesOrderInput(payload);
  const orderId = nextId('SO');
  const reservation = reserveStockForOrder({ db, orderId, skuId, qty });
  const sku = reservation.sku;
  const isShort = !reservation.reserved;

  const order = {
    id: orderId,
    customer,
    priority,
    channel: payload.channel || 'B2B',
    status: isShort ? 'exception' : 'pending',
    carrier: payload.carrier || 'FedEx Ground',
    slaCutoff: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    itemsCount: qty,
    value: Math.round((sku?.unitCost || 50) * qty),
    picker: null,
    skuId,
    qty,
    stockReserved: reservation.reserved,
    note: isShort ? `Short stock (${reservation.available} available, ${qty} needed)` : undefined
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
  const prevStatus = order.status;
  validateOrderTransition(prevStatus, status);

  order.status = status;
  if (picker) order.picker = picker;
  if (status === 'picking' && !order.picker) order.picker = 'Auto-Assigned';

  let dispatch = null;
  if (status === 'shipped' && prevStatus !== 'shipped') {
    const sku = db.skus.find((s) => s.id === order.skuId);
    if (sku && !order.stockDeducted) {
      sku.reserved = Math.max(0, sku.reserved - order.qty);
      sku.onHand = Math.max(0, sku.onHand - order.qty);
      sku.daysSinceLastMove = 0;
      order.stockDeducted = true;
    }
    const result = generateDispatchForOrder({ db, order });
    if (result.created) {
      dispatch = result.dispatch;
    }
  }

  saveDb(db);
  appendAudit('outbound', 'ORDER_STATUS_UPDATED', `${order.id} moved ${prevStatus} -> ${status}`);
  return { order, dispatch };
}

export function listDispatches({ status = '', carrier = '' } = {}) {
  const db = getDb();
  let items = db.dispatches.map((d) => {
    const order = db.salesOrders.find((o) => o.id === d.orderId);
    return { ...d, customer: order?.customer || 'Unknown' };
  });
  if (status) items = items.filter((d) => d.status === status);
  if (carrier) {
    const q = carrier.toLowerCase();
    items = items.filter((d) => (d.carrier || '').toLowerCase() === q);
  }
  return items;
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
  if (!isValidDispatchStatus(status)) {
    const err = new Error(`Invalid dispatch status: ${status}`);
    err.status = 400;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  const prevStatus = dispatch.status;
  dispatch.status = status;
  saveDb(db);
  appendAudit('outbound', 'DISPATCH_UPDATED', `${dispatch.id} moved ${prevStatus} -> ${status}`);
  return dispatch;
}
