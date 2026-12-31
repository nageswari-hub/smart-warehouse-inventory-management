import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarClock, RotateCcw, TriangleAlert } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
const styles = `
  .batch-table { min-width: 0; max-width: 100%; margin-bottom: 20px; overflow-wrap: anywhere; }
  .batch-table :is(.card-header, .card-title, .batch-counts, footer, nav, label) {
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
  }
  .batch-table .batch-counts { margin-bottom: 16px; }
  .batch-table .badge { text-transform: none; }
  .batch-table .badge-success { color: #047857; }
  .batch-table .badge-warning { background: #ffedd5; color: #9a3412; }
  .batch-table .badge-danger { background: #fee2e2; color: #b91c1c; }
  .batch-table .badge-hold { background: #ede9fe; color: #6b21a8; }
  .batch-table .toolbar > * { min-width: 0; flex: 1 1 145px; height: 36px; justify-content: center; }
  .batch-table .toolbar input { flex: 2 1 220px; }
  .batch-table .table-wrap { max-height: 58vh; border: 1px solid var(--border); border-radius: var(--radius-sm); }
  .batch-table table { border-collapse: separate; border-spacing: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .batch-table th { position: sticky; top: 0; z-index: 1; background: var(--bg-page); color: var(--text-secondary); }
  .batch-table th button { display: inline-flex; gap: 5px; align-items: center; background: none; border: 0;
    padding: 4px 0; font: inherit; text-transform: inherit; color: inherit; cursor: pointer; }
  .batch-table th[aria-sort], .batch-table th button:hover { color: var(--primary); }
  .batch-table tr[data-status="expiring_soon"] { background: var(--warning-bg); }
  .batch-table tr[data-status="expired"] { background: var(--danger-bg); }
  .batch-table tr[data-status="quarantined"] { background: #faf5ff; }
  .batch-table .today { color: #991b1b; background: #fee2e2; }
  .batch-table .urgent { color: #b91c1c; font-weight: 600; }
  .batch-table .soon { color: #9a3412; font-weight: 600; }
  .batch-table .numeric { text-align: right; }
  .batch-table tbody tr:hover td { background: rgb(37 99 235 / 6%); }
  .batch-table footer { justify-content: space-between; margin-top: 14px; color: var(--text-secondary); font-size: 13px; }
  .batch-table button:disabled { opacity: .55; cursor: default; }
  .batch-table :focus-visible { outline: 2px solid var(--primary); outline-offset: -1px; }
`;
const statuses = {
  active: ['Active', 'success'],
  expiring_soon: ['Expiring soon', 'warning'],
  expired: ['Expired', 'danger'],
  quarantined: ['Quarantined', 'hold']
};
const columns = [
  ['Batch ID'], ['Lot number'], ['SKU code'], ['Product name'], ['Zone'],
  ['Quantity', 'quantity'], ['Manufactured'], ['Expiry date', 'days'],
  ['Remaining shelf life'], ['Status'], ['Inventory value', 'stockValue']
];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const numbers = new Intl.NumberFormat();
const noFilters = { search: '', status: '', zoneId: '', expiry: '' };
const dayMs = 86400000;
// Date-only batch fields represent UTC calendar days, not local midnight.
function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return null;
  const day = value.slice(0, 10);
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(day).toISOString().slice(0, 10) !== day) return null;
  return new Date(time).toISOString().slice(0, 10);
}
function prepare(batches) {
  const today = Math.floor(Date.now() / dayMs);
  const zones = new Set();
  const counts = { active: 0, expiring_soon: 0, expired: 0, quarantined: 0 };
  let risk = 0;
  let missingValue = false;
  const rows = [];
  for (const batch of Array.isArray(batches) ? batches : []) {
    if (!batch) continue;
    const expiry = calendarDate(batch.expiryDate);
    const days = !expiry ? null : Number.isInteger(batch.daysUntilExpiry)
      ? batch.daysUntilExpiry : Date.parse(expiry) / dayMs - today;
    const lot = batch.batchNumber || batch.lotNumber || batch.id;
    const searchText = [batch.id, lot, batch.skuName, batch.skuId].join(' ').toLowerCase();
    if (batch.zoneId) zones.add(batch.zoneId);
    if (Object.hasOwn(counts, batch.status)) {
      counts[batch.status]++;
      if (batch.status !== 'active') {
        if (Number.isFinite(batch.stockValue)) risk += batch.stockValue;
        else missingValue = true;
      }
    }
    rows.push({ ...batch, lot, expiry, days, searchText });
  }
  return { rows, zones: [...zones].sort(), counts, risk, missingValue };
}
function shelfLife(days) {
  if (days === null) return 'â€”';
  if (days === 0) return <span className="badge today"><TriangleAlert size={13} aria-hidden="true" /> Expires today</span>;
  const duration = numbers.format(Math.abs(days)) + (Math.abs(days) === 1 ? ' day' : ' days');
  if (days < 0) return <span className="urgent">{duration} overdue</span>;
  return <span className={days <= 7 ? 'urgent' : days <= 30 ? 'soon' : undefined}>{duration} left</span>;
}
function inWindow(days, window) {
  if (!window) return true;
  if (days === null) return false;
  return window === 'expired' ? days < 0 : days >= 0 && days <= Number(window);
}
function BatchRow({ row }) {
  const [label, tone] = Object.hasOwn(statuses, row.status) ? statuses[row.status] : ['Unknown', 'neutral'];
  const manufactured = calendarDate(row.manufacturingDate ?? row.manufactureDate ?? row.manufacturedAt);
  return (
    <tr data-status={row.status}>
      <td><strong>{row.id || 'â€”'}</strong></td>
      <td>{row.lot || 'â€”'}</td>
      <td>{row.skuId || 'â€”'}</td>
      <td>{row.skuName || 'â€”'}</td>
      <td>{row.zoneId || 'â€”'}</td>
      <td className="numeric">{Number.isFinite(row.quantity) ? numbers.format(row.quantity) : 'â€”'}</td>
      <td>{manufactured || 'â€”'}</td>
      <td>{row.expiry || 'â€”'}</td>
      <td>{shelfLife(row.days)}</td>
      <td><StatusBadge status={label} tone={tone} /></td>
      <td className="numeric">{Number.isFinite(row.stockValue) ? money.format(row.stockValue) : 'â€”'}</td>
    </tr>
  );
}
export default function BatchTable({ batches, loading = false, error }) {
  const [filters, setFilters] = useState(noFilters);
  const [sort, setSort] = useState({ key: 'days', ascending: true });
  const [size, setSize] = useState(10);
  const [page, setPage] = useState(1);
  const scroll = useRef(null);
  const { rows, zones, counts, risk, missingValue } = useMemo(() => prepare(batches), [batches]);
  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return rows.filter(row =>
      row.searchText.includes(term) &&
      (!filters.status || row.status === filters.status) &&
      (!filters.zoneId || row.zoneId === filters.zoneId) &&
      inWindow(row.days, filters.expiry)
    ).sort((a, b) => {
      const left = a[sort.key];
      const right = b[sort.key];
      if (!Number.isFinite(left)) return Number.isFinite(right) ? 1 : 0;
      if (!Number.isFinite(right)) return -1;
      return sort.ascending ? left - right : right - left;
    });
  }, [rows, filters, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const visible = filtered.slice(start, start + size);
  const initial = loading && !rows.length;
  const hasFilters = Object.values(filters).some(Boolean);
  useEffect(() => { scroll.current.scrollTop = 0; }, [current, filters, sort, size]);
  function changeFilter(event) {
    const { name, value } = event.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(1);
  }
  function changeSort(key) {
    setSort({ key, ascending: sort.key !== key || !sort.ascending });
    setPage(1);
  }
  return (
    <section className="card batch-table" aria-label="Batch and lot expiry" aria-busy={loading}>
      <style>{styles}</style>
      <header className="card-header">
        <h3 className="card-title"><CalendarClock size={18} aria-hidden="true" /> Batch &amp; lot expiry</h3>
        {!initial && Array.isArray(batches) && (
          <div className="card-sub" title="Expired, expiring soon and quarantined lots">
            Value at risk: <strong>{missingValue ? 'Incomplete' : money.format(risk)}</strong>
          </div>
        )}
      </header>
      {error && <div className="error-banner" role="alert">
        {typeof error === 'string' ? error : error.message || 'Unable to load batches.'}
        {!!rows.length && ' Showing previously loaded batches.'}
      </div>}
      {loading && <p className="card-sub" role="status">{initial ? 'Loading batchesâ€¦' : 'Refreshing batchesâ€¦'}</p>}
      {!initial && Array.isArray(batches) && (
        <div className="batch-counts" aria-label="All batch records">
          <span className="badge badge-neutral">Total {rows.length}</span>
          {Object.entries(statuses).map(([key, [label, tone]]) => (
            <span key={key} className={`badge badge-${tone}`}>{label} {counts[key]}</span>
          ))}
        </div>
      )}
      <div className="toolbar">
        <input className="input" type="search" name="search" placeholder="Lot number, product or SKU"
          aria-label="Search batches" value={filters.search} onChange={changeFilter} />
        <select className="select" name="status" aria-label="Batch status" value={filters.status} onChange={changeFilter}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select className="select" name="zoneId" aria-label="Warehouse zone" value={filters.zoneId} onChange={changeFilter}>
          <option value="">All zones</option>
          {zones.map(zone => <option key={zone}>{zone}</option>)}
        </select>
        <select className="select" name="expiry" aria-label="Expiry window" value={filters.expiry} onChange={changeFilter}>
          <option value="">All expiry dates</option>
          <option value="expired">Expired</option>
          {[7, 15, 30].map(days => <option key={days} value={days}>Next {days} days</option>)}
        </select>
        <button type="button" className="btn" disabled={!hasFilters} onClick={() => { setFilters(noFilters); setPage(1); }}>
          <RotateCcw size={14} aria-hidden="true" /> Reset filters
        </button>
      </div>
      <div className="table-wrap" ref={scroll} tabIndex={0} role="region" aria-label="Scrollable batch records">
        <table aria-label="Inventory lots and shelf life">
          <thead>
            <tr>
              {columns.map(([label, key]) => {
                const active = sort.key === key;
                const Icon = !active ? ArrowUpDown : sort.ascending ? ArrowUp : ArrowDown;
                return (
                  <th key={label} scope="col" className={key && key !== 'days' ? 'numeric' : undefined}
                    aria-sort={active ? (sort.ascending ? 'ascending' : 'descending') : undefined}>
                    {key ? <button type="button" onClick={() => changeSort(key)}>
                      {label} <Icon size={13} aria-hidden="true" />
                    </button> : label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {initial ? Array.from({ length: 5 }, (_, index) => (
              <tr key={index} aria-hidden="true">
                {columns.map(([label]) => <td key={label}><div className="progress-bar" /></td>)}
              </tr>
            )) : visible.map((row, index) => <BatchRow key={row.id ?? index} row={row} />)}
          </tbody>
        </table>
      </div>
      {!initial && !visible.length && (!error || rows.length > 0) && (
        <div className="empty-state">{hasFilters ? 'No lots match these filters.' : 'No batches are being tracked.'}</div>
      )}
      {!initial && rows.length > 0 && (
        <footer>
          <span role="status">{visible.length ? `${start + 1}â€“${start + visible.length}` : '0'} of {filtered.length} batches</span>
          <label>Rows per page
            <select className="select" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}>
              {[10, 25, 50].map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <nav aria-label="Batch pages">
            <button type="button" className="btn btn-sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current} of {pages}</span>
            <button type="button" className="btn btn-sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </nav>
        </footer>
      )}
    </section>
  );
}
