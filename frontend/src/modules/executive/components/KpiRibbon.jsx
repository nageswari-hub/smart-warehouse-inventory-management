import React from 'react';
import {
  DollarSign,
  CheckCircle2,
  Truck,
  Warehouse,
  AlertTriangle
} from 'lucide-react';
import { KpiCard } from '../../../components/ui/UiPrimitives.jsx';
export default function KpiRibbon({ summary, zoneCount = 0 }) {
  return (
    <div className="kpi-grid">
      <KpiCard
        title="Total Inventory Value"
        value={`$${summary.totalInventoryValue.toLocaleString()}`}
        subtitle={`${summary.totalOnHandUnits.toLocaleString()} units on hand`}
        icon={DollarSign}
        iconBg="#eff6ff"
        iconColor="#2563eb"
      />
      <KpiCard
        title="Order Fill Rate"
        value={`${summary.fillRatePct}%`}
        subtitle={`${summary.fillRateDelta >= 0 ? '+' : ''}${summary.fillRateDelta}% vs yesterday`}
        icon={CheckCircle2}
        iconBg="#ecfdf5"
        iconColor="#059669"
      />
      <KpiCard
        title="On-Time Shipping"
        value={`${summary.onTimeShipPct}%`}
        subtitle={`${summary.shippedOrders} shipped â€¢ ${summary.activeOrders} active`}
        icon={Truck}
        iconBg="#f0f9ff"
        iconColor="#0284c7"
      />
      <KpiCard
        title="Warehouse Utilization"
        value={`${summary.utilizationPct}%`}
        subtitle={`${zoneCount} active storage zones`}
        icon={Warehouse}
        iconBg="#fffbeb"
        iconColor="#d97706"
      />
      <KpiCard
        title="Items Requiring Attention"
        value={summary.lowStockCount + summary.exceptionOrders}
        subtitle={`${summary.lowStockCount} low stock â€¢ ${summary.exceptionOrders} order exceptions`}
        icon={AlertTriangle}
        iconBg="#fef2f2"
        iconColor="#dc2626"
      />
    </div>
  );
}
