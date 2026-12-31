import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
import { adjustStock } from '../api.js';
const styles = `
  .sku-table { min-width: 0; max-width: 100%; margin-bottom: 20px; }
  .sku-table .card-header, .sku-table footer, .sku-table nav, .sku-table label {
    display: flex; align-items: center; flex-wrap: wrap; gap: 10px;
  }
  .sku-table footer { justify-content: space-between; margin-top: 16px; color: var(--text-secondary); font-size: 13px; }
  .sku-table .table-wrap { max-height: 60vh; border: 1px solid var(--border); border-radius: var(--radius-sm); }
  .sku-table table { border-collapse: separate; border-spacing: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .sku-table th { position: sticky; top: 0; z-index: 1; background: var(--bg-page); color: var(--text-secondary); }
  .sku-table th button {
    display: inline-flex; align-items: center; gap: 6px; border: 0; padding: 4px 0;
    font: inherit; letter-spacing: inherit; text-transform: inherit; background: none; color: inherit; cursor: pointer;
  }
  .sku-table th button:hover, .sku-table th[aria-sort] { color: var(--primary); }
  .sku-table button:disabled { opacity: .55; cursor: default; }
  .sku-table :focus-visible { outline: 2px solid var(--primary); outline-offset: -1px; }
  .sku-table .numeric { text-align: right; }
  .sku-table .product { display: block; max-width: 26ch; overflow: hidden; text-overflow: ellipsis; }
  .sku-table td:first-child { color: var(--text-muted); }
  .sku-table tr[data-health="low"] { background: var(--warning-bg); }
  .sku-table tr:is([data-health="critical"], [data-health="out_of_stock"]) { background: var(--danger-bg); }
  .sku-table tbody tr:hover td { background: rgb(37 99 235 / 6%); }
  .sku-table .badge-success { color: #047857; }
  .sku-table .badge-warning { color: #9a3412; background: #ffedd5; }
  .sku-table .badge-danger { color: #b91c1c; background: #fee2e2; }
  .sku-table .badge-out { background: #881337; color: white; }
  .sku-table .class-A { background: #ede9fe; color: #5b21b6; }
  .sku-table .class-B { background: #dbeafe; color: #1e40af; }
  .sku-table .class-C { background: #ccfbf1; color: #115e59; }
  .sku-table .progress-bar { min-width: 38px; }
  .sku-table .stock-actions { display: flex; gap: 5px; align-items: center; }
  .sku-table .increase { color: #fff; background: #047857; border-color: #047857; }
  .sku-table .decrease { color: #fff; background: #b91c1c; border-color: #b91c1c; }
  .sku-table .stock-actions button:hover:not(:disabled) { filter: brightness(.92); }
  .sku-table dialog { width: min(400px, 92vw); margin: auto; color: var(--text-primary); }
  .sku-table dialog::backdrop { background: rgb(15 23 42 / 45%); }
  .sku-table dialog form, .sku-table dialog label { display: grid; gap: 10px; font-size: 13px; }
  .sku-table dialog form { gap: 16px; overflow-wrap: anywhere; }
  .sku-table dialog input { min-width: 0; width: 100%; }
  .sku-table .stock-note { margin: 0 0 12px; padding: 10px; border-radius: var(--radius-sm);
    color: #065f46; background: var(--success-bg); font-size: 13px; overflow-wrap: anywhere; }
  .sku-table .stock-note.warning { color: #92400e; background: var(--warning-bg); }
  .sku-table .stock-note.error { color: #991b1b; background: var(--danger-bg); }
  .sku-table .changed td { background: #d1fae5; }
  @media (prefers-reduced-motion: no-preference) {
    .sku-table tbody td { transition: background-color .35s ease; }
  }
  @media (max-width: 600px) {
    .sku-table .stock-actions button { min-height: 36px; }
  }
`;
const columns = [
  ['id', 'SKU code'], ['name', 'Product name'], ['category', 'Category'],
  ['zoneId', 'Warehouse zone'], ['bin', 'Bin location'], ['abcClass', 'ABC class'],
  ['onHand', 'On hand', true], ['reserved', 'Reserved', true], ['available', 'Available', true],
  ['reorderPoint', 'Reorder level', true], ['daysOfSupply', 'Days of supply', true],
  ['stockValue', 'Stock value', true], ['status', 'Inventory health']
];
const classes = { A: 'High value', B: 'Medium value', C: 'Lower value' };
const quantity = new Intl.NumberFormat();
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const emptyRows = [];
function health(sku) {
  if (sku.available === 0 || sku.onHand === 0) return 'out_of_stock';
  return sku.status;
}
function fieldValue(sku, [key, , numeric]) {
  const value = key === 'status' ? health(sku) : sku[key];
  if (numeric) {
    // PR02 uses 999 when demand is zero.
    if (key === 'daysOfSupply' && value === 999) return null;
    return Number.isFinite(value) ? value : null;
  }
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}
function renderCell(sku, column) {
  const [key, , numeric] = column;
  const value = fieldValue(sku, column);
  if (key === 'abcClass') {
    if (!Object.hasOwn(classes, value)) return <span className="badge badge-neutral">Unclassified</span>;
    return <span className={`badge class-${value}`} title={classes[value]}
      aria-label={`Class ${value}, ${classes[value]}`}>Class {value}</span>;
  }
  if (value === null) return 'â€”';
  switch (key) {
    case 'id': return <strong>{value}</strong>;
    case 'name': return <span className="product" title={value}>{value}</span>;
    case 'bin': return <code>{value}</code>;
    case 'status': return <StatusBadge status={value} tone={value === 'out_of_stock' ? 'out' : undefined} />;
    case 'stockValue': return currency.format(value);
    case 'daysOfSupply': return quantity.format(value) + ' d';
    default: return numeric ? quantity.format(value) : value;
  }
}
function compareRows(a, b, { column, direction }) {
  const left = fieldValue(a, column);
  const right = fieldValue(b, column);
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  const order = column[2] ? left - right : collator.compare(left, right);
  return direction === 'ascending' ? order : -order;
}
function AdjustmentDialog({ sku, onApply, onClose }) {
  const dialog = useRef(null);
  const [input, setInput] = useState('');
  const [reason, setReason] = useState('');
  const delta = Number(input);
  const valid = /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(input.trim()) &&
    Number.isFinite(delta) && delta !== 0;
  const result = Math.max(0, sku.onHand + delta);
  const allowed = valid && result <= Number.MAX_SAFE_INTEGER && result !== sku.onHand;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} className="card" aria-label="Custom stock adjustment" onCancel={onClose}>
      <form onSubmit={event => {
        event.preventDefault();
        if (allowed && reason.trim()) onApply(delta, reason.trim());
      }}>
        <h4 className="card-title">Adjust {sku.id} Â· {sku.name}</h4>
        <label>Quantity change
          <input className="input" name="delta" placeholder="Positive or negative units" required
            value={input} onChange={event => setInput(event.target.value)} />
        </label>
        <label>Adjustment reason
          <input className="input" name="reason" required value={reason} onChange={event => setReason(event.target.value)} />
        </label>
        <div aria-live="polite">
          On hand: {quantity.format(sku.onHand)} â†’ {allowed ? quantity.format(result) : 'â€”'}
          {input && !allowed && <p className="stock-note error">
            {valid && sku.onHand === 0 && delta < 0 ? 'No stock to remove.' : 'Enter a non-zero change within the supported quantity range.'}
          </p>}
          {allowed && delta < -sku.onHand && <p className="stock-note warning">
            Only {quantity.format(sku.onHand)} units can be removed. Stock will stop at zero.
          </p>}
        </div>
        <footer>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!allowed || !reason.trim()}>Apply change</button>
        </footer>
      </form>
    </dialog>
  );
}
// Set serverPaginated when the parent supplies one page and owns navigation.
export default function SkuTable({ skus, loading = false, serverPaginated = false, onStockAdjusted }) {
  const source = useMemo(() => Array.isArray(skus)
    ? skus.filter((sku) => sku && typeof sku === 'object')
    : emptyRows, [skus]);
  const [updates, setUpdates] = useState(new Map());
  const [busy, setBusy] = useState(new Set());
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState(null);
  const pending = useRef(new Set());
  const timers = useRef(new Map());
  const latest = useRef(source);
  const records = useMemo(() => source.map(row => {
    const patch = updates.get(row.id);
    return patch && (!row.updatedAt || patch.sku.updatedAt > row.updatedAt) ? patch.sku : row;
  }), [source, updates]);
  const editedSku = editing && records.find(row => row.id === editing);
  const recordIds = useMemo(() => JSON.stringify(source.map(row => row.id)), [source]);
  const [sort, setSort] = useState(null);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const scroller = useRef(null);
  const sorted = useMemo(() => sort
    ? [...records].sort((a, b) => compareRows(a, b, sort))
    : records, [records, sort]);
  const pages = Math.max(1, Math.ceil(records.length / pageSize));
  const current = Math.min(page, pages);
  const start = serverPaginated ? 0 : (current - 1) * pageSize;
  const visible = useMemo(() => serverPaginated ? sorted : sorted.slice(start, start + pageSize),
    [sorted, serverPaginated, start, pageSize]);
  const initialLoad = loading && records.length === 0;
  useEffect(() => { latest.current = source; }, [source]);
  useEffect(() => () => {
    pending.current.clear();
    timers.current.forEach(clearTimeout);
  }, []);
  useEffect(() => { setPage(1); }, [recordIds, serverPaginated]);
  useEffect(() => { scroller.current.scrollTop = 0; }, [current, pageSize, sort]);
  function changeSort(column) {
    const descending = sort?.column === column && sort.direction === 'ascending';
    setSort(column ? { column, direction: descending ? 'descending' : 'ascending' } : null);
    setPage(1);
  }
  async function adjust(sku, delta, reason) {
    const { id, onHand } = sku;
    if (pending.current.has(id) || !Number.isFinite(delta) || !delta || (delta < 0 && !onHand)) return;
    if (delta < 0 && (-delta >= 50 || -delta >= onHand / 2)) {
      const limit = -delta > onHand ? ' The reduction will be limited to available on-hand stock.' : '';
      if (!window.confirm(`Reduce ${id} from ${onHand} to ${Math.max(0, onHand + delta)} units?${limit}`)) return;
    }
    pending.current.add(id);
    setBusy(new Set(pending.current));
    setEditing(null);
    setNotice(null);
    try {
      const updated = await adjustStock(id, { delta, reason });
      if (!pending.current.has(id)) return;
      const newer = latest.current.find(row => row.id === id)?.updatedAt > updated.updatedAt;
      const applied = updated.onHand - onHand;
      const message = `${id}: ${applied > 0 ? '+' : ''}${quantity.format(applied)} units applied (${onHand} â†’ ${updated.onHand}).`;
      setNotice({ id, message });
      if (newer) return;
      setUpdates(prev => new Map(prev).set(id, { sku: updated, highlight: true }));
      clearTimeout(timers.current.get(id));
      timers.current.set(id, setTimeout(() => {
        setUpdates(prev => new Map(prev).set(id, { sku: updated, highlight: false }));
        timers.current.delete(id);
      }, 1800));
      try {
        const result = await onStockAdjusted?.(updated);
        if (Array.isArray(result) && result.some(entry => entry?.status === 'rejected')) {
          throw new Error('Partial refresh');
        }
      } catch {
        setNotice({ id, tone: 'warning', message: message + ' Dashboard refresh failed. Refresh inventory to retry.' });
      }
    } catch (error) {
      setNotice({ id, tone: 'error', message: `${id}: ${error?.message || 'Stock adjustment failed.'}` });
    } finally {
      pending.current.delete(id);
      setBusy(new Set(pending.current));
    }
  }
  return (
    <section className="card sku-table" aria-label="SKU inventory" aria-busy={loading}>
      <style>{styles}</style>
      <div className="card-header">
        <div>
          <h3 className="card-title">SKU inventory</h3>
          <p className="card-sub" role="status">
            {initialLoad ? 'Loading inventoryâ€¦' : (
              <>{quantity.format(records.length)} {records.length === 1 ? 'record' : 'records'}
                {serverPaginated && ' on this page'}{loading && ' Â· Refreshingâ€¦'}</>
            )}
          </p>
        </div>
        <button className="btn btn-sm" type="button" disabled={!sort} onClick={() => changeSort(null)}>
          <RotateCcw size={14} aria-hidden="true" /> Reset sorting
        </button>
      </div>
      {notice && <div className={`stock-note ${notice.tone || ''}`} role={notice.tone ? 'alert' : 'status'}>
        {notice.message}
      </div>}
      {editedSku && <AdjustmentDialog sku={editedSku} onClose={() => setEditing(null)}
        onApply={(delta, reason) => adjust(editedSku, delta, reason)} />}
      <div className="table-wrap" ref={scroller} tabIndex={0} role="region" aria-label="Scrollable inventory">
        <table aria-label="SKU stock and inventory health">
          <thead>
            <tr>
              <th scope="col" aria-label="Row number">#</th>
              {columns.map((column) => {
                const [key, label, numeric] = column;
                const direction = sort?.column === column ? sort.direction : undefined;
                const Icon = !direction ? ArrowUpDown : direction === 'ascending' ? ArrowUp : ArrowDown;
                return (
                  <th key={key} scope="col" aria-sort={direction} className={numeric ? 'numeric' : undefined}>
                    <button type="button" onClick={() => changeSort(column)}>
                      {label} <Icon size={13} aria-hidden="true" />
                    </button>
                  </th>
                );
              })}
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {initialLoad ? Array.from({ length: 5 }, (_, index) => (
              <tr key={index} aria-hidden="true">
                <td><div className="progress-bar" /></td>
                {columns.map(([key]) => <td key={key}><div className="progress-bar" /></td>)}
                <td><div className="progress-bar" /></td>
              </tr>
            )) : visible.map((sku, index) => (
              <tr key={sku.id ?? index} data-health={health(sku)} aria-busy={busy.has(sku.id)}
                className={updates.get(sku.id)?.highlight ? 'changed' : undefined}>
                <td>{quantity.format(start + index + 1)}</td>
                {columns.map((column) => (
                  <td key={column[0]} className={column[2] ? 'numeric' : undefined}>
                    {renderCell(sku, column)}
                  </td>
                ))}
                <td>
                  {busy.has(sku.id) ? <span role="status">Updating {sku.id}â€¦</span> :
                    !sku.id || !Number.isFinite(sku.onHand) ? 'â€”' : (
                      <div className="stock-actions">
                        <button type="button" className="btn btn-sm increase" title="Add 25 units"
                          aria-label={`Add 25 units to ${sku.id}`}
                          onClick={() => adjust(sku, 25, 'Quick restock')}>+25</button>
                        <button type="button" className="btn btn-sm decrease" title="Remove up to 10 units"
                          disabled={sku.onHand <= 0} aria-label={`Remove 10 units from ${sku.id}`}
                          onClick={() => adjust(sku, -10, 'Cycle count deduction')}>-10</button>
                        <button type="button" className="btn btn-sm" title="Custom adjustment"
                          aria-label={`Adjust stock for ${sku.id}`} onClick={() => setEditing(sku.id)}>Custom</button>
                      </div>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && records.length === 0 && (
        <div className="empty-state">No SKUs to display. Check the current inventory filters.</div>
      )}
      {!serverPaginated && records.length > 0 && (
        <footer>
          <label>Rows per page
            <select className="select" value={pageSize} onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}>
              {[10, 25, 50].map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
          <nav aria-label="Inventory pages">
            <button type="button" className="btn btn-sm" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft size={14} aria-hidden="true" /> Previous
            </button>
            <span aria-live="polite">Page {quantity.format(current)} of {quantity.format(pages)}</span>
            <button type="button" className="btn btn-sm" disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next <ChevronRight size={14} aria-hidden="true" />
            </button>
          </nav>
        </footer>
      )}
    </section>
  );
}
