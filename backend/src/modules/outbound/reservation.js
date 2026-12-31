export function getAvailableStock(sku) {
  if (!sku) return 0;
  return (sku.onHand || 0) - (sku.reserved || 0);
}

export function reserveStockForOrder({ db, orderId, skuId, qty }) {
  const sku = db.skus.find((s) => s.id === skuId) || null;
  const available = getAvailableStock(sku);

  const existingOrder = orderId ? db.salesOrders?.find((o) => o.id === orderId) : null;
  if (existingOrder?.stockReserved) {
    return {
      reserved: true,
      duplicate: true,
      available,
      sku
    };
  }

  if (!sku) {
    return {
      reserved: false,
      duplicate: false,
      available: 0,
      sku: null,
      reason: 'SKU_NOT_FOUND'
    };
  }

  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      reserved: false,
      duplicate: false,
      available,
      sku,
      reason: 'INVALID_QUANTITY'
    };
  }

  if (available < qty) {
    return {
      reserved: false,
      duplicate: false,
      available,
      sku,
      reason: 'INSUFFICIENT_STOCK'
    };
  }

  sku.reserved = (sku.reserved || 0) + qty;
  if (existingOrder) {
    existingOrder.stockReserved = true;
  }

  return {
    reserved: true,
    duplicate: false,
    available: getAvailableStock(sku),
    sku
  };
}
