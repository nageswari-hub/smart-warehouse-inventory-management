export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExecutiveCsv(kpis) {
  const rows = [
    ['Metric', 'Value'],
    ['Total Inventory Value ($)', kpis.totalInventoryValue],
    ['Total On-Hand Units', kpis.totalOnHandUnits],
    ['Total Reserved Units', kpis.totalReservedUnits],
    ['Warehouse Utilization (%)', kpis.utilizationPct],
    ['Order Fill Rate (%)', kpis.fillRatePct],
    ['On-Time Shipping (%)', kpis.onTimeShipPct],
    ['Inventory Accuracy (%)', kpis.inventoryAccuracyPct],
    ['Low Stock SKUs', kpis.lowStockCount],
    ['Dead Stock SKUs (60d+)', kpis.deadStockCount],
    ['Open Purchase Orders', kpis.openPOs],
    ['Active Sales Orders', kpis.activeOrders],
    ['Order Exceptions', kpis.exceptionOrders]
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
