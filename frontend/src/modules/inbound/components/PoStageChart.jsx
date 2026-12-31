import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export default function PoStageChart({ pos = [] }) {
  const statusChartData = ['scheduled', 'arrived', 'receiving', 'qc_pending', 'completed'].map((st) => ({
    status: st.replace('_', ' '),
    count: pos.filter((p) => p.status === st).length
  }));

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">PO Stage Distribution</h3>
          <p className="card-sub">Count of purchase orders per receiving stage</p>
        </div>
      </div>
      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <BarChart data={statusChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="status" fontSize={12} stroke="#64748b" />
            <YAxis allowDecimals={false} fontSize={12} stroke="#64748b" />
            <Tooltip />
            <Bar dataKey="count" name="POs" fill="#0284c7" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
