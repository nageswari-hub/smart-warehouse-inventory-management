import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

export default function SlaTrendChart({ trends }) {
  return (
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
  );
}
