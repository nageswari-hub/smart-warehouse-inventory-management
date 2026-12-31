import React from 'react';
import { Layers, Users, Truck } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function WavePlannerPanel({ waves = [], carrierSla = [], labor = null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Automated Pick Wave Planner</h3>
              <p className="card-sub">Orders grouped by SLA risk score with carton recommendations</p>
            </div>
            <Layers size={18} color="#b45309" />
          </div>
          <div className="alert-list">
            {waves.map((wave) => (
              <div key={wave.waveId} className="alert-item info">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div className="alert-title">
                    {wave.waveId} â€” {wave.orderCount} orders ({wave.totalUnits} units â€¢ ~{wave.estMinutes} min)
                  </div>
                  <StatusBadge
                    status={wave.highestRisk}
                    tone={wave.highestRisk === 'critical' ? 'danger' : wave.highestRisk === 'high' ? 'warning' : 'info'}
                  />
                </div>
                <div className="alert-msg" style={{ marginBottom: 6 }}>
                  Value: ${wave.totalValue.toLocaleString()} â€¢ Est. packaging: ${wave.estPackagingCost}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {wave.orders.map((o) => (
                    <span key={o.id} className="badge badge-neutral">
                      {o.id} â€¢ {o.cartonCode} ({o.qty})
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {waves.length === 0 && (
              <div className="empty-state">No pending or picking orders available for wave batching.</div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {labor && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Shift Labor Forecast</h3>
                  <p className="card-sub">Recommended pickers based on active unit workload</p>
                </div>
                <Users size={18} color="#059669" />
              </div>
              <div className="kpi-grid" style={{ marginBottom: 0 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Active Units</div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{labor.totalUnits}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Picker Hours</div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{labor.pickerHours}h</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Recommended Staff</div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{labor.recommendedPickers} pickers</div>
                </div>
              </div>
            </div>
          )}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Carrier SLA Performance</h3>
                <p className="card-sub">Fulfillment completion &amp; exception rate by carrier</p>
              </div>
              <Truck size={18} color="#2563eb" />
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Carrier</th><th>Orders</th><th>Shipped</th><th>Exc.</th><th>Completion</th></tr>
                </thead>
                <tbody>
                  {carrierSla.map((c) => (
                    <tr key={c.carrier}>
                      <td><strong>{c.carrier}</strong></td>
                      <td>{c.totalOrders}</td>
                      <td>{c.shipped}</td>
                      <td>{c.exceptions}</td>
                      <td><strong>{c.completionPct}%</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
