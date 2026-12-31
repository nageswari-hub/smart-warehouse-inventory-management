import React from 'react';
import { Activity } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

export default function ActivityFeed({ activity }) {
  return (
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
        {activity.length === 0 && (
          <div className="empty-state">No activity recorded for this filter.</div>
        )}
      </div>
    </div>
  );
}
