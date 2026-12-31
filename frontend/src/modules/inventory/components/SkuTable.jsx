import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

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
  if (value === null) return '—';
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

// Set serverPaginated when the parent supplies one page and owns navigation.
export default function SkuTable({ skus, loading = false, serverPaginated = false }) {
  const records = useMemo(() => Array.isArray(skus)
    ? skus.filter((sku) => sku && typeof sku === 'object')
    : emptyRows, [skus]);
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

  useEffect(() => { setPage(1); }, [records, serverPaginated]);
  useEffect(() => { scroller.current.scrollTop = 0; }, [current, pageSize, sort]);

  function changeSort(column) {
    const descending = sort?.column === column && sort.direction === 'ascending';
    setSort(column ? { column, direction: descending ? 'descending' : 'ascending' } : null);
    setPage(1);
  }

  return (
    <section className="card sku-table" aria-label="SKU inventory" aria-busy={loading}>
      <style>{styles}</style>
      <div className="card-header">
        <div>
          <h3 className="card-title">SKU inventory</h3>
          <p className="card-sub" role="status">
            {initialLoad ? 'Loading inventory…' : (
              <>{quantity.format(records.length)} {records.length === 1 ? 'record' : 'records'}
                {serverPaginated && ' on this page'}{loading && ' · Refreshing…'}</>
            )}
          </p>
        </div>
        <button className="btn btn-sm" type="button" disabled={!sort} onClick={() => changeSort(null)}>
          <RotateCcw size={14} aria-hidden="true" /> Reset sorting
        </button>
      </div>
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
            </tr>
          </thead>
          <tbody>
            {initialLoad ? Array.from({ length: 5 }, (_, index) => (
              <tr key={index} aria-hidden="true">
                <td><div className="progress-bar" /></td>
                {columns.map(([key]) => <td key={key}><div className="progress-bar" /></td>)}
              </tr>
            )) : visible.map((sku, index) => (
              <tr key={sku.id ?? index} data-health={health(sku)}>
                <td>{quantity.format(start + index + 1)}</td>
                {columns.map((column) => (
                  <td key={column[0]} className={column[2] ? 'numeric' : undefined}>
                    {renderCell(sku, column)}
                  </td>
                ))}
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
