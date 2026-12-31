import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Award, CalendarClock, AlertTriangle } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function SupplierScorecardPanel({ scorecards = [], dockSchedule = [], conflicts = [], throughput = null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Supplier OTIF Scorecard</h3>
              <p className="card-sub">Fill accuracy, QC pass rate &amp; vendor tier ranking</p>
            </div>
            <Award size={18} color="#0369a1" />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>POs</th>
                  <th>Fill %</th>
                  <th>QC %</th>
                  <th>OTIF</th>
                  <th>Tier</th>
                </tr>
              </thead>
              <tbody>
                {scorecards.map((s) => (
                  <tr key={s.supplier}>
                    <td><strong>{s.supplier}</strong></td>
                    <td>{s.totalPOs}</td>
                    <td>{s.fillAccuracyPct}%</td>
                    <td>{s.qcPassRatePct}%</td>
                    <td><strong>{s.otifScore}</strong></td>
                    <td>
                      <StatusBadge
                        status={s.tier}
                        tone={s.tier === 'Strategic' ? 'success' : s.tier === 'Approved' ? 'info' : 'warning'}
                      />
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
              <h3 className="card-title">Vendor OTIF Comparison</h3>
              <p className="card-sub">Composite supplier reliability score (0â€“100)</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={scorecards.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="supplier" fontSize={11} stroke="#64748b" tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis domain={[0, 100]} fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="otifScore" name="OTIF Score" fill="#0369a1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Dock Door Slot Matrix</h3>
              <p className="card-sub">
                {throughput
                  ? `${throughput.remainingUnits.toLocaleString()} units remaining â€¢ Est. ${throughput.estimatedHours}h (${throughput.shiftsRequired} shifts)`
                  : 'Current dock allocations'}
              </p>
            </div>
            <CalendarClock size={18} color="#0284c7" />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Dock</th><th>Active POs</th><th>Pending Units</th><th>Next ETA</th><th>Status</th></tr>
              </thead>
              <tbody>
                {dockSchedule.map((d) => (
                  <tr key={d.dockDoor}>
                    <td><strong>{d.dockDoor}</strong></td>
                    <td>{d.activePOs}</td>
                    <td>{d.pendingUnits}</td>
                    <td>{d.nextEta ? new Date(d.nextEta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'â€”'}</td>
                    <td>
                      <StatusBadge
                        status={d.status}
                        tone={d.status === 'congested' ? 'danger' : d.status === 'busy' ? 'warning' : 'success'}
                      />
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
              <h3 className="card-title">Dock Schedule Conflicts (&lt;90 min gap)</h3>
              <p className="card-sub">Overlapping inbound appointments needing reschedule</p>
            </div>
            <AlertTriangle size={17} color="#d97706" />
          </div>
          <div className="alert-list">
            {conflicts.map((c, idx) => (
              <div key={`${c.dockDoor}-${c.firstPo}-${idx}`} className="alert-item warning">
                <div className="alert-title">{c.dockDoor}: {c.firstPo} &amp; {c.secondPo}</div>
                <div className="alert-msg">
                  Only {c.gapMinutes} min gap â€” shift {c.secondPo} by +{c.recommendedShiftMinutes} min.
                </div>
              </div>
            ))}
            {conflicts.length === 0 && (
              <div className="empty-state">No overlapping dock appointments detected.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
