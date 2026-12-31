import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ShieldCheck, TrendingUp, AlertOctagon } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

export default function ForecastPanel({ forecast }) {
  if (!forecast) return null;
  const { health, inboundForecast, outboundForecast, zoneProjections, anomalies } = forecast;

  const chartData = inboundForecast.points.map((pt, idx) => ({
    label: pt.label,
    inbound: pt.projected,
    inboundHigh: pt.upperBound,
    outbound: outboundForecast.points[idx]?.projected ?? 0
  }));

  const gradeColor = health.grade === 'A' ? '#059669' : health.grade === 'B' ? '#2563eb' : health.grade === 'C' ? '#d97706' : '#dc2626';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">7-Day Throughput Forecast</h3>
              <p className="card-sub">
                Linear regression projection (Inbound R²={inboundForecast.rSquared} • Outbound R²={outboundForecast.rSquared})
              </p>
            </div>
            <TrendingUp size={18} color="#2563eb" />
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <ComposedChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" fontSize={12} stroke="#64748b" />
                <YAxis fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="inboundHigh" name="Inbound Upper Band" stroke="#93c5fd" fill="#dbeafe" />
                <Line type="monotone" dataKey="inbound" name="Projected Inbound" stroke="#2563eb" strokeWidth={2.5} />
                <Line type="monotone" dataKey="outbound" name="Projected Outbound" stroke="#059669" strokeWidth={2.5} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Executive Health Scorecard</h3>
              <p className="card-sub">Weighted operational index across fill rate, SLA, accuracy &amp; capacity</p>
            </div>
            <ShieldCheck size={18} color={gradeColor} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 16 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 14,
                background: `${gradeColor}15`,
                color: gradeColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 700,
                border: `2px solid ${gradeColor}`
              }}
            >
              {health.grade}
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{health.score} / 100</div>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>Composite Warehouse Readiness Score</div>
            </div>
          </div>
          <table>
            <tbody>
              <tr><td>Fill Rate Contribution (30%)</td><td style={{ textAlign: 'right' }}><strong>+{health.breakdown.fillRateWeighted}</strong></td></tr>
              <tr><td>On-Time Ship Contribution (25%)</td><td style={{ textAlign: 'right' }}><strong>+{health.breakdown.onTimeWeighted}</strong></td></tr>
              <tr><td>Inventory Accuracy (25%)</td><td style={{ textAlign: 'right' }}><strong>+{health.breakdown.accuracyWeighted}</strong></td></tr>
              <tr><td>Utilization Balance (20%)</td><td style={{ textAlign: 'right' }}><strong>+{health.breakdown.utilizationWeighted}</strong></td></tr>
              <tr><td>Exception / Low-Stock Penalty</td><td style={{ textAlign: 'right', color: '#dc2626' }}><strong>-{health.breakdown.operationalPenalty}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Zone Days-to-Full Capacity Projection</h3>
              <p className="card-sub">Estimated runway based on net projected daily inflow</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Free Space</th>
                  <th>Daily Inflow</th>
                  <th>Days to Full</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {zoneProjections.map((z) => (
                  <tr key={z.id}>
                    <td><strong>{z.name}</strong></td>
                    <td>{z.remaining.toLocaleString()}</td>
                    <td>+{z.projectedDailyInflow}/d</td>
                    <td>{z.daysToFull === null ? '—' : `${z.daysToFull} days`}</td>
                    <td><StatusBadge status={z.risk} tone={z.risk === 'critical' ? 'danger' : z.risk === 'warning' ? 'warning' : 'success'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Statistical Anomalies (Z-Score)</h3>
              <p className="card-sub">Days diverging from rolling historical average</p>
            </div>
            <AlertOctagon size={17} color="#d97706" />
          </div>
          <div className="alert-list">
            {anomalies.map((a, idx) => (
              <div key={`${a.field}-${a.date}-${idx}`} className={`alert-item ${a.severity}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="alert-title">{a.field} {a.direction} ({a.date})</div>
                  <StatusBadge status={a.severity} />
                </div>
                <div className="alert-msg">
                  Observed <strong>{a.value}</strong> vs mean {a.mean} (z = {a.zScore})
                </div>
              </div>
            ))}
            {anomalies.length === 0 && (
              <div className="empty-state">No statistical anomalies detected in the selected window.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
