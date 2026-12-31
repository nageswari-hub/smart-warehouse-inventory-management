export function createSeedData() {
  const today = new Date();
  const daysFromNow = (offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  const hoursFromNow = (offset) => {
    const d = new Date(today);
    d.setHours(d.getHours() + offset);
    return d.toISOString();
  };
  const zones = [
    { id: 'Z-A', name: 'Zone A â€” Electronics', capacity: 2500, used: 2040, tempC: 21.4, humidity: 44, manager: 'A. Sharma' },
    { id: 'Z-B', name: 'Zone B â€” Cold Chain', capacity: 1200, used: 960, tempC: 3.8, humidity: 62, manager: 'R. Patel' },
    { id: 'Z-C', name: 'Zone C â€” Fast-Moving', capacity: 4000, used: 3320, tempC: 22.1, humidity: 48, manager: 'M. Nair' },
    { id: 'Z-D', name: 'Zone D â€” Bulk Storage', capacity: 6000, used: 4180, tempC: 23.0, humidity: 51, manager: 'K. Reddy' },
    { id: 'Z-E', name: 'Zone E â€” Returns & QC', capacity: 800, used: 420, tempC: 21.8, humidity: 46, manager: 'S. Iyer' }
  ];
  const skus = [
    { id: 'SKU-1001', name: 'Industrial Barcode Scanner Pro', category: 'Electronics', zoneId: 'Z-A', bin: 'A-01-04', onHand: 145, reserved: 28, reorderPoint: 50, maxCapacity: 300, unitCost: 185, abcClass: 'A', daysSinceLastMove: 1, velocity30d: 210 },
    { id: 'SKU-1002', name: 'Thermal Shipping Label Roll (4x6)', category: 'Packaging', zoneId: 'Z-C', bin: 'C-04-12', onHand: 42, reserved: 30, reorderPoint: 120, maxCapacity: 800, unitCost: 14, abcClass: 'A', daysSinceLastMove: 0, velocity30d: 540 },
    { id: 'SKU-1003', name: 'RFID Pallet Tag Pack (100ct)', category: 'Electronics', zoneId: 'Z-A', bin: 'A-02-09', onHand: 28, reserved: 12, reorderPoint: 45, maxCapacity: 250, unitCost: 68, abcClass: 'A', daysSinceLastMove: 2, velocity30d: 135 },
    { id: 'SKU-1004', name: 'Chilled Vaccine Carrier Box', category: 'Cold Chain', zoneId: 'Z-B', bin: 'B-01-02', onHand: 64, reserved: 14, reorderPoint: 40, maxCapacity: 150, unitCost: 240, abcClass: 'A', daysSinceLastMove: 1, velocity30d: 92 },
    { id: 'SKU-1005', name: 'Heavy-Duty Stretch Wrap 18"', category: 'Packaging', zoneId: 'Z-C', bin: 'C-02-07', onHand: 310, reserved: 65, reorderPoint: 100, maxCapacity: 600, unitCost: 26, abcClass: 'B', daysSinceLastMove: 0, velocity30d: 320 },
    { id: 'SKU-1006', name: 'Insulated Gel Ice Pack (Case)', category: 'Cold Chain', zoneId: 'Z-B', bin: 'B-02-05', onHand: 22, reserved: 18, reorderPoint: 60, maxCapacity: 220, unitCost: 39, abcClass: 'B', daysSinceLastMove: 1, velocity30d: 180 },
    { id: 'SKU-1007', name: 'Steel Pallet Rack Beam 96"', category: 'Bulk', zoneId: 'Z-D', bin: 'D-03-01', onHand: 420, reserved: 40, reorderPoint: 80, maxCapacity: 500, unitCost: 95, abcClass: 'B', daysSinceLastMove: 12, velocity30d: 48 },
    { id: 'SKU-1008', name: 'Wireless Handheld Terminal', category: 'Electronics', zoneId: 'Z-A', bin: 'A-03-06', onHand: 18, reserved: 11, reorderPoint: 25, maxCapacity: 120, unitCost: 420, abcClass: 'A', daysSinceLastMove: 3, velocity30d: 55 },
    { id: 'SKU-1009', name: 'Corrugated Carton Box (M)', category: 'Packaging', zoneId: 'Z-C', bin: 'C-01-03', onHand: 890, reserved: 140, reorderPoint: 250, maxCapacity: 1500, unitCost: 3.5, abcClass: 'C', daysSinceLastMove: 0, velocity30d: 980 },
    { id: 'SKU-1010', name: 'Hydraulic Pallet Jack Seal Kit', category: 'Bulk', zoneId: 'Z-D', bin: 'D-05-11', onHand: 95, reserved: 0, reorderPoint: 20, maxCapacity: 150, unitCost: 54, abcClass: 'C', daysSinceLastMove: 74, velocity30d: 4 },
    { id: 'SKU-1011', name: 'Cold-Room Temp Sensor Node', category: 'Electronics', zoneId: 'Z-B', bin: 'B-03-01', onHand: 76, reserved: 8, reorderPoint: 30, maxCapacity: 160, unitCost: 112, abcClass: 'B', daysSinceLastMove: 4, velocity30d: 42 },
    { id: 'SKU-1012', name: 'Anti-Static Bubble Cushion Roll', category: 'Packaging', zoneId: 'Z-C', bin: 'C-05-08', onHand: 14, reserved: 9, reorderPoint: 40, maxCapacity: 240, unitCost: 32, abcClass: 'B', daysSinceLastMove: 2, velocity30d: 110 },
    { id: 'SKU-1013', name: 'Forklift Safety Beacon LED', category: 'Bulk', zoneId: 'Z-D', bin: 'D-02-04', onHand: 128, reserved: 6, reorderPoint: 25, maxCapacity: 180, unitCost: 48, abcClass: 'C', daysSinceLastMove: 62, velocity30d: 6 },
    { id: 'SKU-1014', name: 'Refurbished Dock Tablet Stand', category: 'Returns', zoneId: 'Z-E', bin: 'E-01-03', onHand: 36, reserved: 4, reorderPoint: 15, maxCapacity: 80, unitCost: 75, abcClass: 'C', daysSinceLastMove: 19, velocity30d: 11 }
  ];
  const batches = [
    { id: 'LOT-2401', skuId: 'SKU-1004', quantity: 30, expiryDate: daysFromNow(14), status: 'expiring_soon', bin: 'B-01-02' },
    { id: 'LOT-2402', skuId: 'SKU-1004', quantity: 34, expiryDate: daysFromNow(120), status: 'active', bin: 'B-01-03' },
    { id: 'LOT-2403', skuId: 'SKU-1006', quantity: 22, expiryDate: daysFromNow(9), status: 'expiring_soon', bin: 'B-02-05' },
    { id: 'LOT-2404', skuId: 'SKU-1011', quantity: 76, expiryDate: daysFromNow(360), status: 'active', bin: 'B-03-01' },
    { id: 'LOT-2405', skuId: 'SKU-1014', quantity: 12, expiryDate: daysFromNow(45), status: 'quarantined', bin: 'E-01-03' },
    { id: 'LOT-2406', skuId: 'SKU-1002', quantity: 42, expiryDate: daysFromNow(280), status: 'active', bin: 'C-04-12' }
  ];
  const purchaseOrders = [
    { id: 'PO-5001', supplier: 'Apex Label Co.', dockDoor: 'DOCK-1', eta: hoursFromNow(1), status: 'receiving', expectedQty: 400, receivedQty: 260, qcStatus: 'in_progress', skuId: 'SKU-1002', unitCost: 14, createdAt: daysFromNow(-3) },
    { id: 'PO-5002', supplier: 'ZebraTech Logistics', dockDoor: 'DOCK-2', eta: hoursFromNow(3), status: 'arrived', expectedQty: 60, receivedQty: 0, qcStatus: 'pending', skuId: 'SKU-1008', unitCost: 420, createdAt: daysFromNow(-5) },
    { id: 'PO-5003', supplier: 'CryoPack Industries', dockDoor: 'DOCK-3', eta: hoursFromNow(5), status: 'scheduled', expectedQty: 150, receivedQty: 0, qcStatus: 'pending', skuId: 'SKU-1006', unitCost: 39, createdAt: daysFromNow(-2) },
    { id: 'PO-5004', supplier: 'OmniRFID Systems', dockDoor: 'DOCK-1', eta: hoursFromNow(-2), status: 'qc_pending', expectedQty: 120, receivedQty: 118, qcStatus: 'pending', skuId: 'SKU-1003', unitCost: 68, createdAt: daysFromNow(-4) },
    { id: 'PO-5005', supplier: 'SafeWrap Corp', dockDoor: 'DOCK-4', eta: hoursFromNow(-18), status: 'completed', expectedQty: 200, receivedQty: 200, qcStatus: 'passed', skuId: 'SKU-1005', unitCost: 26, createdAt: daysFromNow(-6) },
    { id: 'PO-5006', supplier: 'PolyGuard Packaging', dockDoor: 'DOCK-2', eta: hoursFromNow(10), status: 'scheduled', expectedQty: 140, receivedQty: 0, qcStatus: 'pending', skuId: 'SKU-1012', unitCost: 32, createdAt: daysFromNow(-1) },
    { id: 'PO-5007', supplier: 'MetroBox Supplies', dockDoor: 'DOCK-4', eta: hoursFromNow(-24), status: 'completed', expectedQty: 500, receivedQty: 495, qcStatus: 'passed', skuId: 'SKU-1009', unitCost: 3.5, createdAt: daysFromNow(-7) }
  ];
  const putAwayTasks = [
    { id: 'PA-301', poId: 'PO-5001', skuId: 'SKU-1002', qty: 260, targetBin: 'C-04-12', assignee: 'R. Verma', status: 'in_progress', startedAt: hoursFromNow(-1) },
    { id: 'PA-302', poId: 'PO-5004', skuId: 'SKU-1003', qty: 118, targetBin: 'A-02-09', assignee: 'T. Singh', status: 'pending', startedAt: null },
    { id: 'PA-303', poId: 'PO-5005', skuId: 'SKU-1005', qty: 200, targetBin: 'C-02-07', assignee: 'M. Das', status: 'completed', startedAt: hoursFromNow(-16) },
    { id: 'PA-304', poId: 'PO-5007', skuId: 'SKU-1009', qty: 495, targetBin: 'C-01-03', assignee: 'N. Rao', status: 'completed', startedAt: hoursFromNow(-22) }
  ];
  const salesOrders = [
    { id: 'SO-8001', customer: 'MedCore Hospitals', priority: 'urgent', channel: 'B2B', status: 'picking', carrier: 'BlueDart Express', slaCutoff: hoursFromNow(2), itemsCount: 18, value: 4320, picker: 'V. Kumar', skuId: 'SKU-1004', qty: 18 },
    { id: 'SO-8002', customer: 'QuickMart Retail', priority: 'high', channel: 'B2B', status: 'packing', carrier: 'Delhivery Freight', slaCutoff: hoursFromNow(4), itemsCount: 30, value: 420, picker: 'P. Joshi', skuId: 'SKU-1002', qty: 30 },
    { id: 'SO-8003', customer: 'NorthStar Electronics', priority: 'normal', channel: 'Wholesale', status: 'ready_to_ship', carrier: 'FedEx Ground', slaCutoff: hoursFromNow(6), itemsCount: 12, value: 2220, picker: 'A. Menon', skuId: 'SKU-1001', qty: 12 },
    { id: 'SO-8004', customer: 'FreshLine Pharma', priority: 'urgent', channel: 'B2B', status: 'exception', carrier: 'DHL Cold', slaCutoff: hoursFromNow(1), itemsCount: 18, value: 702, picker: 'V. Kumar', skuId: 'SKU-1006', qty: 18, note: 'Short stock â€” awaiting PO-5003' },
    { id: 'SO-8005', customer: 'UrbanCart Online', priority: 'high', channel: 'E-Commerce', status: 'pending', carrier: 'Ecom Express', slaCutoff: hoursFromNow(5), itemsCount: 140, value: 490, picker: null, skuId: 'SKU-1009', qty: 140 },
    { id: 'SO-8006', customer: 'GlobalBuild Supply', priority: 'normal', channel: 'Wholesale', status: 'shipped', carrier: 'Safexpress', slaCutoff: hoursFromNow(-6), itemsCount: 40, value: 3800, picker: 'P. Joshi', skuId: 'SKU-1007', qty: 40 },
    { id: 'SO-8007', customer: 'TechWave Fulfillment', priority: 'high', channel: 'B2B', status: 'picking', carrier: 'BlueDart Express', slaCutoff: hoursFromNow(3), itemsCount: 11, value: 4620, picker: 'S. Khan', skuId: 'SKU-1008', qty: 11 },
    { id: 'SO-8008', customer: 'EcoPack Direct', priority: 'normal', channel: 'E-Commerce', status: 'shipped', carrier: 'FedEx Ground', slaCutoff: hoursFromNow(-12), itemsCount: 65, value: 1690, picker: 'A. Menon', skuId: 'SKU-1005', qty: 65 }
  ];
  const dispatches = [
    { id: 'DSP-901', orderId: 'SO-8003', carrier: 'FedEx Ground', trackingNo: 'FX-88291044', dockDoor: 'OUT-1', status: 'staged', scheduledAt: hoursFromNow(3) },
    { id: 'DSP-902', orderId: 'SO-8006', carrier: 'Safexpress', trackingNo: 'SX-44901273', dockDoor: 'OUT-2', status: 'in_transit', scheduledAt: hoursFromNow(-6) },
    { id: 'DSP-903', orderId: 'SO-8008', carrier: 'FedEx Ground', trackingNo: 'FX-88290911', dockDoor: 'OUT-3', status: 'delivered', scheduledAt: hoursFromNow(-12) }
  ];
  const kpiHistory = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (13 - idx));
    const wave = Math.sin(idx * 0.65);
    return {
      date: d.toISOString().slice(5, 10),
      fillRate: Number((95.4 + wave * 1.6 + idx * 0.12).toFixed(1)),
      onTimeShip: Number((94.1 + Math.cos(idx * 0.5) * 1.8 + idx * 0.1).toFixed(1)),
      inboundUnits: Math.round(620 + wave * 120 + idx * 14),
      outboundUnits: Math.round(590 + Math.cos(idx * 0.4) * 110 + idx * 16),
      utilization: Number((71.5 + idx * 0.35 + wave * 1.2).toFixed(1)),
      accuracy: Number((98.6 + (idx % 3) * 0.25).toFixed(2))
    };
  });
  const auditLogs = [
    { id: 'LOG-1', module: 'inbound', action: 'PO_RECEIVING', detail: 'PO-5001 receiving at DOCK-1 (260/400 units)', timestamp: hoursFromNow(-1) },
    { id: 'LOG-2', module: 'outbound', action: 'ORDER_EXCEPTION', detail: 'SO-8004 flagged short-stock for SKU-1006', timestamp: hoursFromNow(-2) },
    { id: 'LOG-3', module: 'inventory', action: 'LOW_STOCK_ALERT', detail: 'SKU-1002 below reorder point (42 < 120)', timestamp: hoursFromNow(-3) },
    { id: 'LOG-4', module: 'executive', action: 'SNAPSHOT_SYNC', detail: 'Daily warehouse KPI rollup completed', timestamp: hoursFromNow(-5) }
  ];
  return {
    zones,
    skus,
    batches,
    purchaseOrders,
    putAwayTasks,
    salesOrders,
    dispatches,
    kpiHistory,
    auditLogs
  };
}
