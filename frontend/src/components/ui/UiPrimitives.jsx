import React from 'react';

export function KpiCard({ title, value, subtitle, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="card kpi-card">
      <div className="kpi-top">
        <span>{title}</span>
        {Icon && (
          <div className="kpi-icon" style={{ background: iconBg, color: iconColor }}>
            <Icon size={17} />
          </div>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      {subtitle && <div className="kpi-foot">{subtitle}</div>}
    </div>
  );
}

export function StatusBadge({ status, tone }) {
  const map = {
    healthy: 'success',
    active: 'success',
    completed: 'success',
    passed: 'success',
    shipped: 'success',
    delivered: 'success',
    normal: 'neutral',
    scheduled: 'info',
    arrived: 'info',
    pending: 'neutral',
    staged: 'info',
    in_transit: 'info',
    receiving: 'info',
    picking: 'info',
    packing: 'warning',
    ready_to_ship: 'success',
    in_progress: 'info',
    qc_pending: 'warning',
    low: 'warning',
    high: 'warning',
    quarantined: 'warning',
    expiring_soon: 'danger',
    critical: 'danger',
    urgent: 'danger',
    exception: 'danger',
    dead: 'neutral'
  };
  const variant = tone || map[status] || 'neutral';
  const label = String(status || 'unknown').replace(/_/g, ' ');
  return <span className={`badge badge-${variant}`}>{label}</span>;
}

export function ProgressBar({ value, tone }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const resolved = tone || (pct >= 88 ? 'danger' : pct >= 70 ? 'warning' : 'success');
  return (
    <div className="progress-bar">
      <div className={`progress-fill ${resolved}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
