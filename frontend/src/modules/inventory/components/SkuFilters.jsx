import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ListFilter, RotateCcw, Search, X } from 'lucide-react';

const styles = `
  .sku-filters { container: sku-filters / inline-size; margin-bottom: 16px; min-width: 0; }
  .sku-filters .toolbar {
    display: grid; grid-template-columns: minmax(200px, 2fr) repeat(3, minmax(130px, 1fr)) auto;
    align-items: end; margin-bottom: 0;
  }
  .sku-filters label, .sku-filters .search-field {
    display: grid; gap: 6px; min-width: 0; color: var(--text-secondary); font-size: 13px; font-weight: 500;
  }
  .sku-filters .input, .sku-filters .select {
    width: 100%; min-width: 0; height: 38px; background: var(--bg-surface); text-overflow: ellipsis;
  }
  .sku-filters .search-box { position: relative; display: flex; align-items: center; }
  .sku-filters .search-box > svg { position: absolute; left: 11px; color: var(--text-muted); pointer-events: none; }
  .sku-filters .input { padding-inline: 34px; }
  .sku-filters .clear-search {
    position: absolute; right: 3px; display: grid; place-items: center; width: 32px; height: 32px;
    background: transparent; border: 0; color: var(--text-secondary); cursor: pointer;
  }
  .sku-filters .btn { height: 38px; justify-content: center; }
  .sku-filters .btn:disabled { cursor: default; opacity: .55; }
  .sku-filters .filter-summary {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 14px;
    font-size: 13px; color: var(--text-secondary);
  }
  .sku-filters .filter-summary [role=status] { margin-inline-start: auto; }
  .sku-filters .badge { text-transform: none; font-size: 12px; padding: 6px 10px; }
  .sku-filters button.badge { cursor: pointer; border: 0; max-width: 100%; color: #075985; }
  .sku-filters button.badge span { overflow: hidden; text-overflow: ellipsis; }
  .sku-filters button.badge svg { flex-shrink: 0; }
  .sku-filters button.badge:hover { background: #dbeafe; }
  .sku-filters :focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
  @container sku-filters (max-width: 780px) {
    .sku-filters .toolbar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sku-filters .search-field { grid-column: 1 / -1; }
  }
  @container sku-filters (max-width: 500px) {
    .sku-filters .toolbar { grid-template-columns: minmax(0, 1fr); }
  }
`;

const classes = { A: 'Class A', B: 'Class B', C: 'Class C' };
const statuses = { healthy: 'Healthy', low: 'Low Stock', critical: 'Critical Stock', dead: 'Dead Stock' };
const text = (value) => typeof value === 'string' ? value.trim() : '';

function normalize(filters) {
  return {
    search: text(filters?.search),
    abcClass: text(filters?.abcClass).toUpperCase(),
    status: text(filters?.status).toLowerCase(),
    zoneId: text(filters?.zoneId)
  };
}

function zoneOptions(zones) {
  const options = new Map();
  for (const zone of Array.isArray(zones) ? zones : []) {
    const id = text(typeof zone === 'string' ? zone : zone?.id);
    if (id) options.set(id, text(zone?.name) || id);
  }
  return options;
}

export default function SkuFilters({ filters, onFiltersChange, zones, resultCount, loading = false }) {
  const [local, setLocal] = useState({});
  const current = normalize(filters ?? local);
  const [draft, setDraft] = useState(current.search);
  const input = useRef(null);
  const timer = useRef(null);
  const searchId = React.useId();
  const options = useMemo(() => {
    const choices = zoneOptions(zones);
    if (current.zoneId && !choices.has(current.zoneId)) choices.set(current.zoneId, current.zoneId);
    return choices;
  }, [zones, current.zoneId]);

  useEffect(() => {
    setDraft(current.search);
    return () => clearTimeout(timer.current);
  }, [current.search]);

  function apply(next) {
    clearTimeout(timer.current);
    const value = normalize(next);
    setDraft(value.search);
    if (value.search.toLowerCase() === current.search.toLowerCase() &&
        value.abcClass === current.abcClass && value.status === current.status &&
        value.zoneId === current.zoneId) return;
    if (filters == null) setLocal(value);
    onFiltersChange?.(value);
  }

  // Keep the timer independent of parent renders, but always use the latest filters.
  const latestSearch = useRef(null);
  useEffect(() => {
    latestSearch.current = (search) => apply({ ...current, search });
  });

  function typeSearch(value) {
    clearTimeout(timer.current);
    setDraft(value);
    timer.current = setTimeout(() => latestSearch.current(value), 300);
  }

  function change(key, value) {
    // A dropdown selection commits pending text in the same request.
    apply({ ...current, search: draft, [key]: value });
    if (key === 'search') input.current?.focus();
  }

  const dropdowns = [
    ['abcClass', 'ABC classification', 'All Classes', Object.entries(classes)],
    ['status', 'Inventory health', 'All Statuses', Object.entries(statuses)],
    ['zoneId', 'Warehouse zone', 'All Zones', [...options]]
  ];
  const chips = [
    ['search', current.search && 'Search: ' + current.search],
    ['abcClass', classes[current.abcClass]],
    ['status', statuses[current.status]],
    ['zoneId', options.get(current.zoneId) || current.zoneId]
  ].filter(([, label]) => label);

  return (
    <section className="card sku-filters" aria-label="SKU search and filters">
      <style>{styles}</style>
      <div className="toolbar">
        <div className="search-field">
          <label htmlFor={searchId}>Search inventory</label>
          <div className="search-box">
            <Search size={16} aria-hidden="true" />
            <input id={searchId} ref={input} className="input" placeholder="SKU code or product name"
              value={draft} onChange={(event) => typeSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  change('search', '');
                }
              }} />
            {draft && (
              <button type="button" className="clear-search" aria-label="Clear search"
                onClick={() => change('search', '')}><X size={16} aria-hidden="true" /></button>
            )}
          </div>
        </div>
        {dropdowns.map(([key, label, all, choices]) => (
          <label key={key}>
            {label}
            <select className="select" value={current[key]} onChange={(event) => change(key, event.target.value)}>
              <option value="">{all}</option>
              {choices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        ))}
        <button className="btn" type="button" disabled={!chips.length && !draft.trim()} onClick={() => apply({})}>
          <RotateCcw size={14} aria-hidden="true" /> Reset all
        </button>
      </div>
      <div className="filter-summary">
        <span className="badge badge-neutral">
          <ListFilter size={14} aria-hidden="true" /> {chips.length} active {chips.length === 1 ? 'filter' : 'filters'}
        </span>
        {chips.map(([key, label]) => (
          <button className="badge badge-info" type="button" key={key} aria-label={'Remove ' + label}
            onClick={() => change(key, '')}>
            <span>{label}</span><X size={13} aria-hidden="true" />
          </button>
        ))}
        <span role="status">
          {loading ? 'Filtering inventory…' : Number.isInteger(resultCount) && resultCount >= 0
            ? `${resultCount.toLocaleString()} ${resultCount === 1 ? 'result' : 'results'}` : null}
        </span>
      </div>
    </section>
  );
}
