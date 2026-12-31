import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  DollarSign,
  CheckCircle2,
  Truck,
  Warehouse,
  AlertTriangle,
  Download,
  Activity
} from 'lucide-react';
import { KpiCard, ProgressBar, StatusBadge } from '../../components/ui/UiPrimitives.jsx';
import { executiveApi } from './api.js';

export default function ExecutiveDashboard() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [zones, setZones] = useState([]);
  const [activity, setActivity] = useState([]);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await fetch(executiveApi.exportUrl);
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'executive-warehouse-summary.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const loadData = async (rangeDays = days) => {
    try {
      setLoading(true);
      setError('');
      const [s, t, z, a] = await Promise.all([
        executiveApi.getSummary(),
        executiveApi.getTrends(rangeDays),
        executiveApi.getZones(),
        executiveApi.getActivity(10)
      ]);
      setSummary(s.kpis);
      setTrends(t);
      setZones(z);
      setActivity(a);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(days);
  }, [days]);

  if (error) {
    return (
      <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Failed to load executive metrics: {error}</span>
        <button className="btn btn-sm" onClick={() => loadData(days)}>Retry</button>
      </div>
    );
  }
  if (loading || !summary) return <div className="empty-state">Loading executive overview...</div>;

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn btn-sm ${days === 7 ? 'btn-primary' : ''}`} onClick={() => setDays(7)}>
            Last 7 Days
          </button>
          <button className={`btn btn-sm ${days === 14 ? 'btn-primary' : ''}`} onClick={() => setDays(14)}>
            Last 14 Days
          </button>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleExportCsv} disabled={exporting}>
          <Download size={14} /> {exporting ? 'Exporting...' : 'Export CSV Summary'}
        </button>
      </div>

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
          subtitle={`${summary.shippedOrders} shipped • ${summary.activeOrders} active`}
          icon={Truck}
          iconBg="#f0f9ff"
          iconColor="#0284c7"
        />
        <KpiCard
          title="Warehouse Utilization"
          value={`${summary.utilizationPct}%`}
          subtitle={`${zones.length} active storage zones`}
          icon={Warehouse}
          iconBg="#fffbeb"
          iconColor="#d97706"
        />
        <KpiCard
          title="Items Requiring Attention"
          value={summary.lowStockCount + summary.exceptionOrders}
          subtitle={`${summary.lowStockCount} low stock • ${summary.exceptionOrders} order exceptions`}
          icon={AlertTriangle}
          iconBg="#fef2f2"
          iconColor="#dc2626"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Inbound vs. Outbound Unit Throughput</h3>
              <p className="card-sub">Daily unit flow across the last {days} days</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" fontSize={12} stroke="#64748b" />
                <YAxis fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="inboundUnits" name="Inbound Units" stroke="#2563eb" fill="#bfdbfe" fillOpacity={0.55} />
                <Area type="monotone" dataKey="outboundUnits" name="Outbound Units" stroke="#059669" fill="#a7f3d0" fillOpacity={0.55} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Service Level Trend (%)</h3>
              <p className="card-sub">Order fill rate &amp; on-time dispatch SLA</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" fontSize={12} stroke="#64748b" />
                <YAxis domain={[90, 100]} fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="fillRate" name="Fill Rate %" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="onTimeShip" name="On-Time Ship %" stroke="#d97706" strokeWidth={2.5} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Zone Capacity &amp; Environment</h3>
              <p className="card-sub">Live utilization, SKU count, and sensor telemetry per zone</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Manager</th>
                  <th>SKUs</th>
                  <th>Value</th>
                  <th>Temp / RH</th>
                  <th>Utilization</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((z) => (
                  <tr key={z.id}>
                    <td><strong>{z.name}</strong></td>
                    <td>{z.manager}</td>
                    <td>{z.skuCount}</td>
                    <td>${z.stockValue.toLocaleString()}</td>
                    <td>{z.tempC}°C / {z.humidity}%</td>
                    <td style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ProgressBar value={z.utilizationPct} />
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{z.utilizationPct}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Cross-Module Activity Feed</h3>
              <p className="card-sub">Latest operational events across all 4 dashboards</p>
            </div>
            <Activity size={17} color="#64748b" />
          </div>
          <div className="alert-list">
            {activity.map((item) => (
              <div key={item.id} className="alert-item info" style={{ padding: '9px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <StatusBadge status={item.module} tone="info" />
                  <span style={{ fontSize: 11, color: '#64748b' }}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="alert-msg" style={{ color: '#334155', marginTop: 4 }}>{item.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
