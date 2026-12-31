import React, { useMemo } from 'react';
import { Boxes, CalendarClock, CircleAlert, Layers } from 'lucide-react';
import { KpiCard } from '../../../components/ui/UiPrimitives.jsx';

const styles = `
  .inventory-kpis { container: inventory-kpis / inline-size; }
  .inventory-kpis .kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .inventory-kpis .kpi-card { overflow-wrap: anywhere; }
  .inventory-kpis .kpi-top { gap: 8px; color: var(--text-secondary); }
  .inventory-kpis .kpi-icon { flex-shrink: 0; }
  .inventory-kpis .kpi-value { font-variant-numeric: tabular-nums; }
  .inventory-kpis .kpi-foot { color: var(--text-secondary); line-height: 1.6; }
  .inventory-kpis .urgent { color: #b91c1c; font-weight: 600; }
  .inventory-kpis .caution { color: #92400e; font-weight: 600; }
  .inventory-kpis .progress-bar { display: block; min-width: 0; width: 76%; }
  .inventory-kpis .kpi-value .progress-bar { width: 45%; height: 22px; margin: 5px 0; }
  @container inventory-kpis (max-width: 920px) {
    .inventory-kpis .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @container inventory-kpis (max-width: 470px) {
    .inventory-kpis .kpi-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .inventory-kpis .kpi-card { transition: box-shadow 160ms, transform 160ms; }
    .inventory-kpis .kpi-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px #0f172a12; }
  }
`;

const number = new Intl.NumberFormat();

// An incomplete quantity column is unknown, not a total of just the reporting rows.
function stockTotals(skus) {
  if (!Array.isArray(skus)) return {};
  const totals = { onHand: 0, available: 0, reserved: 0 };
  const fields = Object.keys(totals);
  for (const sku of skus) {
    for (const field of fields) {
      const raw = sku?.[field];
      const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
      if (totals[field] === null) continue;
      totals[field] = Number.isFinite(value) && value >= 0 ? totals[field] + value : null;
    }
  }
  return totals;
}

function countBy(records, field) {
  const counts = new Map();
  if (Array.isArray(records)) {
    for (const record of records) {
      const key = record?.[field];
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function Metric({ title, icon, tone, value, loading, children }) {
  const skeleton = <span className="progress-bar" aria-hidden="true" />;
  const known = Number.isFinite(value);
  return (
    <KpiCard
      title={<span aria-busy={loading}>{title}</span>}
      icon={icon}
      iconBg={`var(--${tone}-bg)`}
      iconColor={`var(--${tone})`}
      value={loading ? skeleton : known ? number.format(value) : '—'}
      subtitle={loading ? skeleton : known ? children : 'Data unavailable'}
    />
  );
}

// Pass a boolean for a full load or individual flags for independent section loads.
export default function InventoryKpis({ skus, alerts, batches, loading = false }) {
  const stock = useMemo(() => stockTotals(skus), [skus]);
  const severity = useMemo(() => countBy(alerts, 'severity'), [alerts]);
  const status = useMemo(() => countBy(batches, 'status'), [batches]);
  const critical = severity.get('critical') ?? 0;
  const warnings = severity.get('warning') ?? 0;
  const expired = status.get('expired') ?? 0;
  const expiring = status.get('expiring_soon') ?? 0;
  const quarantined = status.get('quarantined') ?? 0;
  const pending = (key) => loading === true || Boolean(loading?.[key]);
  const details = [];
  if (Number.isFinite(stock.available)) details.push(number.format(stock.available) + ' available');
  if (Number.isFinite(stock.reserved)) details.push(number.format(stock.reserved) + ' reserved');

  return (
    <section className="inventory-kpis" aria-label="Inventory key figures">
      <style>{styles}</style>
      <div className="kpi-grid">
        <Metric title="Total visible SKUs" icon={Boxes} tone="info" loading={pending('skus')}
          value={Array.isArray(skus) ? skus.length : null}>
          Products in the current view
        </Metric>
        <Metric title="Total stock units" icon={Layers} tone="success" loading={pending('skus')}
          value={stock.onHand}>
          {details.join(' · ') || 'On hand'}
        </Metric>
        <Metric title="Active stock alerts" icon={CircleAlert} loading={pending('alerts')}
          tone={critical ? 'danger' : warnings ? 'warning' : 'info'}
          value={Array.isArray(alerts) ? alerts.length : null}>
          <span className={critical ? 'urgent' : undefined}>{number.format(critical)} critical</span>
          {' · '}
          <span className={warnings ? 'caution' : undefined}>{number.format(warnings)} warning</span>
        </Metric>
        <Metric title="Total batches" icon={CalendarClock} loading={pending('batches')}
          tone={expired ? 'danger' : expiring || quarantined ? 'warning' : 'info'}
          value={Array.isArray(batches) ? batches.length : null}>
          {expired > 0 && <><span className="urgent">{number.format(expired)} expired</span>{' · '}</>}
          {number.format(expiring)} expiring soon · {number.format(quarantined)} quarantined
        </Metric>
      </div>
    </section>
  );
}
