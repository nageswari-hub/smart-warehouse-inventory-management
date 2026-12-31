export function classifyVendorTier(score) {
  if (score >= 90) return 'Strategic';
  if (score >= 75) return 'Approved';
  return 'Watchlist';
}

export function buildSupplierScorecards(purchaseOrders = []) {
  const grouped = new Map();
  for (const po of purchaseOrders) {
    const key = po.supplier || 'Unknown Vendor';
    if (!grouped.has(key)) {
      grouped.set(key, {
        supplier: key,
        totalPOs: 0,
        completedPOs: 0,
        qcPassed: 0,
        expectedUnits: 0,
        receivedUnits: 0,
        totalValue: 0
      });
    }
    const entry = grouped.get(key);
    entry.totalPOs += 1;
    entry.expectedUnits += Number(po.expectedQty) || 0;
    entry.receivedUnits += Number(po.receivedQty) || 0;
    entry.totalValue += (Number(po.expectedQty) || 0) * (Number(po.unitCost) || 0);
    if (po.status === 'completed') entry.completedPOs += 1;
    if (po.qcStatus === 'passed') entry.qcPassed += 1;
  }
  return Array.from(grouped.values())
    .map((v) => {
      const fillAccuracyPct = v.expectedUnits > 0
        ? Number(Math.min(100, (v.receivedUnits / v.expectedUnits) * 100).toFixed(1))
        : 0;
      const completionRatePct = v.totalPOs > 0
        ? Number(((v.completedPOs / v.totalPOs) * 100).toFixed(1))
        : 0;
      const qcPassRatePct = v.completedPOs > 0
        ? Number(((v.qcPassed / v.completedPOs) * 100).toFixed(1))
        : 100;
      const otifScore = Number((fillAccuracyPct * 0.45 + qcPassRatePct * 0.35 + completionRatePct * 0.2).toFixed(1));
      return {
        ...v,
        totalValue: Math.round(v.totalValue),
        fillAccuracyPct,
        completionRatePct,
        qcPassRatePct,
        otifScore,
        tier: classifyVendorTier(otifScore)
      };
    })
    .sort((a, b) => b.otifScore - a.otifScore);
}

export function detectDockConflicts(purchaseOrders = [], slotMinutes = 90) {
  const byDoor = new Map();
  for (const po of purchaseOrders) {
    if (po.status === 'completed' || !po.dockDoor || !po.eta) continue;
    if (!byDoor.has(po.dockDoor)) byDoor.set(po.dockDoor, []);
    byDoor.get(po.dockDoor).push(po);
  }
  const conflicts = [];
  for (const [dockDoor, list] of byDoor.entries()) {
    const sorted = [...list].sort((a, b) => Date.parse(a.eta) - Date.parse(b.eta));
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      const gapMinutes = Math.round((Date.parse(curr.eta) - Date.parse(prev.eta)) / 60000);
      if (Number.isFinite(gapMinutes) && gapMinutes < slotMinutes) {
        conflicts.push({
          dockDoor,
          firstPo: prev.id,
          secondPo: curr.id,
          gapMinutes: Math.max(0, gapMinutes),
          recommendedShiftMinutes: slotMinutes - Math.max(0, gapMinutes)
        });
      }
    }
  }
  return conflicts;
}

export function planReceivingThroughput(purchaseOrders = [], unitsPerHourPerCrew = 65, crews = 2) {
  const open = purchaseOrders.filter((p) => p.status !== 'completed');
  const remainingUnits = open.reduce((sum, p) => sum + Math.max(0, (Number(p.expectedQty) || 0) - (Number(p.receivedQty) || 0)), 0);
  const hourlyCapacity = Math.max(1, unitsPerHourPerCrew * Math.max(1, crews));
  const estimatedHours = Number((remainingUnits / hourlyCapacity).toFixed(1));
  const shiftsRequired = Math.max(0, Math.ceil(estimatedHours / 8));
  return {
    openPOs: open.length,
    remainingUnits,
    crews: Math.max(1, crews),
    hourlyCapacity,
    estimatedHours,
    shiftsRequired
  };
}

export function summarizeDockSchedule(purchaseOrders = []) {
  const doors = ['DOCK-1', 'DOCK-2', 'DOCK-3', 'DOCK-4'];
  return doors.map((door) => {
    const assigned = purchaseOrders.filter((p) => p.dockDoor === door && p.status !== 'completed');
    const pendingUnits = assigned.reduce((sum, p) => sum + Math.max(0, (Number(p.expectedQty) || 0) - (Number(p.receivedQty) || 0)), 0);
    return {
      dockDoor: door,
      activePOs: assigned.length,
      pendingUnits,
      nextEta: assigned.length > 0 ? assigned.sort((a, b) => Date.parse(a.eta) - Date.parse(b.eta))[0].eta : null,
      status: assigned.length >= 2 ? 'congested' : assigned.length === 1 ? 'busy' : 'available'
    };
  });
}
