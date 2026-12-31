import { nextId } from '../../db/store.js';

export function buildTrackingNumber(carrier = 'FX') {
  const prefix = String(carrier).slice(0, 2).toUpperCase();
  return `${prefix}-${Math.floor(10000000 + Math.random() * 89999999)}`;
}

export function generateDispatchForOrder({
  db,
  order,
  dockDoor = 'OUT-1',
  status = 'in_transit'
}) {
  const existing = db.dispatches.find((d) => d.orderId === order.id);
  if (existing) {
    return { dispatch: existing, created: false };
  }

  const dispatch = {
    id: nextId('DSP'),
    orderId: order.id,
    carrier: order.carrier,
    trackingNo: buildTrackingNumber(order.carrier),
    dockDoor,
    status,
    scheduledAt: new Date().toISOString()
  };

  db.dispatches.unshift(dispatch);
  return { dispatch, created: true };
}
