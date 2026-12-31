import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

export default function ThroughputChart({ trends, days }) {
  return (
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
  );
}
