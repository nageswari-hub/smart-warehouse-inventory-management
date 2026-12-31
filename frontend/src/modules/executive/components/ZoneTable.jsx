import React, { useMemo, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { ProgressBar, StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function ZoneTable({ zones }) {
  const [sortDesc, setSortDesc] = useState(true);
  const sortedZones = useMemo(() => {
    return [...zones].sort((a, b) =>
      sortDesc ? b.utilizationPct - a.utilizationPct : a.utilizationPct - b.utilizationPct
    );
  }, [zones, sortDesc]);
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Zone Capacity &amp; Environment</h3>
          <p className="card-sub">Live utilization, SKU count, and sensor telemetry per zone</p>
        </div>
        <button className="btn btn-sm" onClick={() => setSortDesc((v) => !v)}>
          <ArrowUpDown size={13} /> {sortDesc ? 'High â†’ Low' : 'Low â†’ High'}
        </button>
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
            {sortedZones.map((z) => {
              const highUtil = z.utilizationPct > 85;
              return (
                <tr key={z.id} style={highUtil || z.tempWarning ? { background: '#fffbeb' } : undefined}>
                  <td>
                    <strong>{z.name}</strong>
                    {highUtil && <span style={{ marginLeft: 6 }}><StatusBadge status="high" tone="warning" /></span>}
                  </td>
                  <td>{z.manager}</td>
                  <td>{z.skuCount}</td>
                  <td>${z.stockValue.toLocaleString()}</td>
                  <td style={z.tempWarning ? { color: '#dc2626', fontWeight: 600 } : undefined}>
                    {z.tempC}Â°C / {z.humidity}%
                  </td>
                  <td style={{ minWidth: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ProgressBar value={z.utilizationPct} />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{z.utilizationPct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
