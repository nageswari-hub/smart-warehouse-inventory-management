import React from 'react';
import { ProgressBar } from '../../../components/ui/UiPrimitives.jsx';

export default function ZoneTable({ zones }) {
  return (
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
  );
}
