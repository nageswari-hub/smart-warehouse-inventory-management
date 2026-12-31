import React, { useMemo, useState } from 'react';
import { Bell, ChevronDown, CircleAlert, Info, Search, TriangleAlert } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

const levels = {
  critical: { rank: 0, icon: CircleAlert, tone: 'danger' },
  warning: { rank: 1, icon: TriangleAlert, tone: 'warning' },
  info: { rank: 2, icon: Info, tone: 'info' }
};
const categories = {
  critical_stock: ['Critical stock', 'Review availability and prioritize replenishment.'],
  low_stock: ['Low stock', 'Check open purchase orders before reordering.'],
  dead_stock: ['Dead stock', 'Review demand and consider transferring idle stock.'],
  expired: ['Expired', 'Keep the lot isolated and request a quality review.'],
  expiring_soon: ['Expiring soon', 'Verify the expiry date and prioritize eligible stock.'],
  quarantined: ['Quarantined', 'Keep the lot on hold until quality clearance.'],
  batch: ['Batch alert', 'Check the lot status before allocation.'],
  other: ['Inventory alert', 'Review the inventory record.']
};
const styles = `
  .inventory-alerts { min-width: 0; container: alerts / inline-size; overflow-wrap: anywhere; }
  .inventory-alerts :is(.card-header, .counts, .headline, .metadata, .feed-footer, .card-title) {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  }
  .inventory-alerts .badge-danger { color: #b91c1c; }
  .inventory-alerts .badge-warning { color: #9a3412; background: #ffedd5; }
  .inventory-alerts .badge-info { color: #075985; }
  .inventory-alerts .toolbar { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; }
  .inventory-alerts .toolbar label { display: flex; align-items: center; position: relative; min-width: 0; }
  .inventory-alerts .toolbar svg { position: absolute; left: 10px; color: var(--text-muted); pointer-events: none; }
  .inventory-alerts .input { width: 100%; padding-left: 32px; }
  .inventory-alerts :is(.input, .select, .btn) { min-width: 0; height: 36px; justify-content: center; }
  .inventory-alerts .btn:disabled { opacity: .55; cursor: default; }
  .inventory-alerts .alert-list { max-height: 32rem; overflow-y: auto; padding: 2px; }
  .inventory-alerts .alert-item { line-height: 1.5; }
  .inventory-alerts .alert-item.warning { border-left-color: #ea580c; }
  .inventory-alerts .alert-item.info { border-left-color: var(--primary); }
  .inventory-alerts .headline > svg { flex: none; color: var(--primary); }
  .inventory-alerts .critical .headline > svg, .inventory-alerts .urgent { color: #b91c1c; }
  .inventory-alerts .warning .headline > svg { color: #c2410c; }
  .inventory-alerts .alert-title { flex: 1 1 150px; }
  .inventory-alerts .metadata, .inventory-alerts .alert-msg, .inventory-alerts .feed-footer {
    font-size: 12.5px; color: var(--text-secondary); margin-top: 6px;
  }
  .inventory-alerts .metadata { gap: 4px 14px; }
  .inventory-alerts summary { display: flex; width: fit-content; align-items: center; gap: 4px;
    cursor: pointer; font-size: 13px; color: var(--primary); margin-top: 8px; }
  .inventory-alerts summary::-webkit-details-marker { display: none; }
  .inventory-alerts details[open] summary svg { transform: rotate(180deg); }
  .inventory-alerts .feed-footer { justify-content: space-between; margin-top: 12px; }
  .inventory-alerts :focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .inventory-alerts .alert-item { transition: box-shadow .15s; }
    .inventory-alerts .alert-item:hover { box-shadow: 0 2px 6px #0f172a15; }
  }
  @container alerts (max-width: 630px) {
    .inventory-alerts .toolbar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .inventory-alerts .toolbar :is(label,button) { grid-column: 1 / -1; }
  }
  @container alerts (max-width: 365px) {
    .inventory-alerts .toolbar { grid-template-columns: minmax(0, 1fr); }
  }
`;

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const firstPage = 5;
const records = (value) => Array.isArray(value) ? value.filter(Boolean) : [];

function dateLabel(value, timestamp = false) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T|$)/.test(value)) return null;
  const day = value.slice(0, 10);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || new Date(day).toISOString().slice(0, 10) !== day) return null;
  return timestamp ? date.toLocaleString() : day;
}

function expiryLabel(days) {
  if (!Number.isFinite(days)) return null;
  if (days === 0) return 'Expires today';
  const duration = Math.abs(days) + (Math.abs(days) === 1 ? ' day' : ' days');
  return days < 0 ? duration + ' overdue' : duration + ' to expiry';
}

function prepareAlerts(alerts, skus, batches) {
  const products = new Map(records(skus).map(s => [s.id, s]));
  const lots = new Map(records(batches).map(b => [b.id, b]));
  return records(alerts).map((alert) => {
    // The compact API uses ALT-BAT-<lot ID>; richer alerts include batchId.
    const batchId = alert.batchId ?? (alert.type === 'batch' && typeof alert.id === 'string' && alert.id.startsWith('ALT-BAT-')
      ? alert.id.slice(8) : null);
    const batch = lots.get(batchId);
    const sku = products.get(alert.skuId);
    const name = alert.name || alert.skuName || sku?.name || batch?.skuName;
    const level = typeof alert.severity === 'string' ? alert.severity.toLowerCase() : '';
    const severity = Object.hasOwn(levels, level) ? level : 'unknown';
    let category = alert.type;
    if (category === 'low_stock' && severity === 'critical') category = 'critical_stock';
    if (category === 'batch') {
      if (alert.status === 'quarantined' || batch?.status === 'quarantined' || /^Quarantined/i.test(alert.title)) category = 'quarantined';
      else if (batch?.status === 'expired' || /^Expired/i.test(alert.title)) category = 'expired';
      else if (batch?.status === 'expiring_soon' || /^Expiring soon/i.test(alert.title)) category = 'expiring_soon';
    }
    if (!Object.hasOwn(categories, category)) category = 'other';
    const search = [name, alert.title, alert.skuId].join(' ').toLowerCase();
    return { alert, batchId, batch, sku, name, severity, category, search };
  }).sort((a, b) => (levels[a.severity]?.rank ?? 3) - (levels[b.severity]?.rank ?? 3));
}

function AlertItem({ item }) {
  const { alert, batchId, batch, sku, name, severity, category } = item;
  const { icon: Icon, tone } = levels[severity] ?? { icon: Info, tone: 'neutral' };
  const [label, recommendation] = categories[category];
  const expiry = dateLabel(alert.expiryDate ?? batch?.expiryDate);
  const timestamp = dateLabel(alert.generatedAt ?? alert.timestamp, true);
  const remaining = expiryLabel(alert.daysUntilExpiry ?? batch?.daysUntilExpiry);
  const value = alert.valueAtRisk ?? alert.stockValue ?? batch?.stockValue;
  const units = alert.quantity ?? batch?.quantity;
  const available = alert.available ?? sku?.available;
  const onHand = alert.onHand ?? sku?.onHand;
  const zone = alert.zoneId || batch?.zoneId || sku?.zoneId;
  const held = alert.status === 'quarantined' || batch?.status === 'quarantined';
  const lotNumber = alert.batchNumber || batch?.batchNumber || batchId;
  return (
    <article className={`alert-item ${severity}`}>
      <div className="headline">
        <Icon size={17} aria-hidden="true" />
        <strong className="alert-title">{name || alert.title || alert.skuId || label}</strong>
        <StatusBadge status={severity} tone={tone} />
      </div>
      <div className="metadata">
        <strong>{label}</strong>
        {alert.skuId && <code>{alert.skuId}</code>}
        {lotNumber && <span>Lot {lotNumber}</span>}
        {remaining && <strong className="urgent">{remaining}</strong>}
        {Number.isFinite(alert.suggestedReorderQuantity) && (
          <strong className={severity === 'critical' ? 'urgent' : undefined}>
            Suggested order: {alert.suggestedReorderQuantity.toLocaleString()} units
          </strong>
        )}
      </div>
      {alert.message && <p className="alert-msg">{alert.message}</p>}
      <details>
        <summary>Details <ChevronDown size={15} aria-hidden="true" /></summary>
        <div className="metadata">
          {Number.isFinite(onHand) && <span>On hand: {onHand.toLocaleString()}</span>}
          {Number.isFinite(available) && <span>Available: {available.toLocaleString()}</span>}
          {Number.isFinite(units) && <span>Lot quantity: {units.toLocaleString()}</span>}
          {zone && <span>Zone: {zone}</span>}
          {expiry && <span>Expiry: {expiry}</span>}
          {Number.isFinite(value) && <span>Value at risk: {money.format(value)}</span>}
          {timestamp && <time dateTime={alert.generatedAt ?? alert.timestamp}>Generated {timestamp}</time>}
        </div>
        <p className="alert-msg">{held ? categories.quarantined[1] : recommendation}</p>
      </details>
    </article>
  );
}

export default function AlertsPanel({ alerts, loading = false, error, skus, batches }) {
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [category, setCategory] = useState('');
  const [expanded, setExpanded] = useState(false);
  const items = useMemo(() => prepareAlerts(alerts, skus, batches), [alerts, skus, batches]);
  const counts = useMemo(() => {
    const totals = { critical: 0, warning: 0, info: 0 };
    for (const item of items) if (Object.hasOwn(totals, item.severity)) totals[item.severity]++;
    return totals;
  }, [items]);
  const matches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter(item => (!severity || severity === item.severity) &&
      (!category || category === item.category) && item.search.includes(term));
  }, [items, search, severity, category]);
  const visible = expanded ? matches : matches.slice(0, firstPage);
  const hasData = Array.isArray(alerts);
  const message = typeof error === 'string' ? error : error?.message;

  function clear() {
    setSearch('');
    setSeverity('');
    setCategory('');
    setExpanded(false);
  }

  return (
    <section className="card inventory-alerts" aria-label="Inventory alerts" aria-busy={loading}>
      <style>{styles}</style>
      <header className="card-header">
        <h3 className="card-title"><Bell size={17} aria-hidden="true" /> Inventory alerts
          {hasData && <span className="badge badge-neutral">{items.length} active</span>}
        </h3>
        {hasData && <div className="counts">
          {Object.entries(levels).map(([key, level]) => (
            <span className={`badge badge-${level.tone}`} key={key}>{counts[key]} {key}</span>
          ))}
        </div>}
      </header>
      {error && <div className="error-banner" role="alert">
        {message || 'Unable to load alerts.'}{hasData && ' Showing previously loaded alerts.'}
      </div>}
      {loading && <p role="status" className="card-sub">{hasData ? 'Refreshing alerts…' : 'Loading alerts…'}</p>}
      {!items.length && loading && [1, 2, 3].map(i => (
        <div className="progress-bar" aria-hidden="true" key={i} style={{ marginTop: 18 }} />
      ))}
      {!loading && !error && !items.length && <div className="empty-state">No active inventory alerts.</div>}
      {items.length > 0 && (
        <>
          <div className="toolbar" onChange={() => setExpanded(false)}>
            <label>
              <Search size={15} aria-hidden="true" />
              <input className="input" type="search" aria-label="Search by product name or SKU"
                placeholder="Product or SKU" value={search} onChange={e => setSearch(e.target.value)} />
            </label>
            <select className="select" aria-label="Severity" value={severity} onChange={e => setSeverity(e.target.value)}>
              <option value="">All severities</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
            <select className="select" aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {Object.entries(categories).map(([key, [label]]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <button type="button" className="btn" disabled={!search && !severity && !category} onClick={clear}>
              Clear filters
            </button>
          </div>
          {matches.length ? (
            <div className="alert-list" role="region" aria-label="Matching alerts" tabIndex={0}>
              {visible.map((item, index) => <AlertItem key={item.alert.id ?? index} item={item} />)}
            </div>
          ) : <div className="empty-state">No alerts match these filters.</div>}
          <footer className="feed-footer">
            <span role="status">Showing {visible.length} of {matches.length} matching alerts</span>
            {matches.length > firstPage && (
              <button type="button" className="btn btn-sm" aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Show more'}</button>
            )}
          </footer>
        </>
      )}
    </section>
  );
}
