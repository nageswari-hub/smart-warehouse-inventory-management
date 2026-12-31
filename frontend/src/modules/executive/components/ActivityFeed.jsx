import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

const MODULES = ['all', 'executive', 'inventory', 'inbound', 'outbound'];

export default function ActivityFeed({ activity }) {
  const [selected, setSelected] = useState('all');

  const filtered = selected === 'all'
    ? activity
    : activity.filter((item) => item.module === selected);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Cross-Module Activity Feed</h3>
          <p className="card-sub">Latest operational events across all 4 dashboards</p>
        </div>
        <Activity size={17} color="#64748b" />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {MODULES.map((mod) => (
          <button
            key={mod}
            className={`btn btn-sm ${selected === mod ? 'btn-primary' : ''}`}
            style={{ textTransform: 'capitalize', padding: '4px 9px', fontSize: 11.5 }}
            onClick={() => setSelected(mod)}
          >
            {mod}
          </button>
        ))}
      </div>
      <div className="alert-list">
        {filtered.map((item) => (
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
        {filtered.length === 0 && (
          <div className="empty-state">No activity recorded for this module.</div>
        )}
      </div>
    </div>
  );
}
