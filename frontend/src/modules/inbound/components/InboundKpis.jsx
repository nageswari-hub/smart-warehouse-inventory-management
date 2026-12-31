import React from 'react';
import { PackageCheck, ClipboardCheck, Layers, Clock } from 'lucide-react';
import { KpiCard } from '../../../components/ui/UiPrimitives.jsx';

export default function InboundKpis({ summary, pendingPutAway = 0 }) {
  const receivedUnits = Number(summary.receivedUnits ?? summary.totalReceived ?? 0);
  const accuracy = Number(summary.accuracy ?? summary.receivingAccuracy ?? 0);
  const arriving = Number(summary.arrivingCount ?? summary.arriving ?? 0);
  const avgDock = summary.avgDockToStock ?? summary.avgDockToStockHours;

  return (
    <div className="kpi-grid">
      <KpiCard
        title="Open Purchase Orders"
        value={summary.openPOs ?? 0}
        subtitle={`${arriving} arrived at dock`}
        icon={PackageCheck}
        iconBg="#eff6ff"
        iconColor="#2563eb"
      />
      <KpiCard
        title="Pending Quality Check"
        value={summary.qcPending ?? 0}
        subtitle="Awaiting QC sign-off"
        icon={ClipboardCheck}
        iconBg="#fffbeb"
        iconColor="#d97706"
      />
      <KpiCard
        title="Units Received"
        value={receivedUnits.toLocaleString()}
        subtitle={`${accuracy}% receiving accuracy`}
        icon={Layers}
        iconBg="#ecfdf5"
        iconColor="#059669"
      />
      <KpiCard
        title="Avg Dock-to-Stock"
        value={avgDock === null || avgDock === undefined ? '—' : `${avgDock}h`}
        subtitle={`${pendingPutAway} put-away tasks open`}
        icon={Clock}
        iconBg="#f0f9ff"
        iconColor="#0284c7"
      />
    </div>
  );
}
