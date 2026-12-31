import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Boxes, CalendarClock, CircleAlert, Layers, RefreshCw } from 'lucide-react';
import { getSkus, getAlerts, getBatches, getAbcSummary } from './api.js';

const sections = [
  {
    key: 'skus', title: 'SKU inventory', icon: Boxes, tone: 'info', load: getSkus,
    empty: 'No SKUs have been added to the inventory.',
    summary: (items) => [
      ['On hand', sum(items, 'onHand')],
      ['Available', sum(items, 'available')],
      ['Reserved', sum(items, 'reserved')]
    ]
  },
  {
    key: 'alerts', title: 'Stock alerts', icon: CircleAlert, tone: 'danger', load: getAlerts,
    empty: 'No active inventory alerts.',
    summary: (items) => [
      ['Critical', count(items, 'severity', 'critical')],
      ['Warning', count(items, 'severity', 'warning')],
      ['Info', count(items, 'severity', 'info')]
    ]
  },
  {
    key: 'batches', title: 'Batch expiry tracking', icon: CalendarClock, tone: 'warning', load: getBatches,
    empty: 'No batches are being tracked.',
    summary: (items) => [
      ['Expired', count(items, 'status', 'expired')],
      ['Expiring soon', count(items, 'status', 'expiring_soon')],
      ['Quarantined', count(items, 'status', 'quarantined')]
    ]
  },
  {
    key: 'abc', title: 'ABC classification', icon: Layers, tone: 'success', load: getAbcSummary,
    empty: 'No inventory is available for classification.',
    summary: (items) => items.map(({ abcClass, skuCount }) => [
      abcClass === 'Unclassified' ? abcClass : 'Class ' + abcClass,
      skuCount.toLocaleString() + (skuCount === 1 ? ' SKU' : ' SKUs')
    ])
  }
];

function sum(items, key) {
  return items.reduce((total, item) => total + item[key], 0).toLocaleString();
}

function count(items, key, value) {
  return items.filter((item) => item[key] === value).length.toLocaleString();
}

function useInventory() {
  const [results, setResults] = useState(() => Object.fromEntries(
    sections.map(({ key }) => [key, { data: null, loading: true, error: null }])
  ));
  const [lastUpdated, setLastUpdated] = useState(null);
  const pending = useRef(new Map());

  const refresh = useCallback((targets = sections) => {
    // Each request settles independently so a slow section never blocks its siblings.
    return Promise.allSettled(targets.map(async ({ key, load }) => {
      if (pending.current.has(key)) return;
      const controller = new AbortController();
      pending.current.set(key, controller);
      const update = (patch) => setResults((prev) => ({
        ...prev, [key]: { ...prev[key], ...patch }
      }));
      update({ loading: true, error: null });
      try {
        const data = await load({}, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) throw new Error('Unexpected inventory response.');
        update({ data, loading: false });
        setLastUpdated(new Date());
      } catch (error) {
        if (!controller.signal.aborted) {
          update({ loading: false, error: error?.message || 'Could not load this section.' });
        }
      } finally {
        if (pending.current.get(key) === controller) pending.current.delete(key);
      }
    }));
  }, []);

  useEffect(() => {
    // Skip the discarded effect during React Strict Mode's development remount.
    let active = true;
    queueMicrotask(() => {
      if (active) refresh();
    });
    return () => {
      active = false;
      pending.current.forEach((controller) => controller.abort());
      pending.current.clear();
    };
  }, [refresh]);

  return { results, lastUpdated, refresh };
}

const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 };

function InventorySection({ section, result, retry }) {
  const { key, title, icon: Icon, tone, summary, empty } = section;
  const { data, loading, error } = result;
  const hasRecords = data?.length && (key !== 'abc' || data.some((item) => item.skuCount > 0));
  const heading = 'inventory-' + key;

  return (
    <section className="card" aria-labelledby={heading} aria-busy={loading}
      style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      <div className="card-header" style={{ flexWrap: 'wrap' }}>
        <div style={row}>
          <span className="kpi-icon" style={{ color: `var(--${tone})`, background: `var(--${tone}-bg)` }}>
            <Icon size={18} aria-hidden="true" />
          </span>
          <h3 className="card-title" id={heading}>{title}</h3>
        </div>
        {data && <span className="badge badge-neutral">
          {data.length.toLocaleString()} {data.length === 1 ? 'record' : 'records'}
        </span>}
      </div>

      {error && (
        <div className="error-banner" role="alert" style={{ ...row, justifyContent: 'space-between' }}>
          <span>{error}{data && ' Showing previously loaded data.'}</span>
          <button type="button" className="btn btn-sm" onClick={retry} aria-label={'Retry ' + title}>
            Retry
          </button>
        </div>
      )}
      {loading && !data && (
        <div aria-hidden="true" style={{ display: 'grid', gap: 12, paddingBlock: 10 }}>
          <div className="progress-bar" style={{ width: '85%' }} />
          <div className="progress-bar" style={{ width: '55%' }} />
        </div>
      )}
      {data && (hasRecords ? (
        <dl style={{ ...row, gap: '12px 24px', borderTop: '1px solid var(--border)', paddingTop: 14, margin: 0 }}>
          {summary(data).map(([label, value]) => (
            <div key={label} style={{ flex: '1 1 90px' }}>
              <dt className="card-sub">{label}</dt>
              <dd style={{ margin: '5px 0 0', fontSize: 17, fontWeight: 600 }}>{value}</dd>
            </div>
          ))}
        </dl>
      ) : <div className="empty-state">{empty}</div>)}
    </section>
  );
}

export default function InventoryDashboard() {
  const { results, lastUpdated, refresh } = useInventory();
  const busy = Object.values(results).some((result) => result.loading);
  const failed = sections.filter(({ key }) => results[key].error);

  return (
    <section aria-labelledby="inventory-overview">
      <header className="card-header" style={{ flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h2 id="inventory-overview" style={{ margin: 0, fontSize: 20 }}>Inventory overview</h2>
          <p className="card-sub" style={{ marginTop: 5 }}>
            Review stock availability, replenishment alerts and lot expiry across all zones.
          </p>
        </div>
        <div style={row}>
          <span className="card-sub" role="status">
            {busy ? (lastUpdated ? 'Refreshing inventory…' : 'Loading inventory…') : (
              <>
                {failed.length > 0 && `${failed.length} of ${sections.length} sections failed. `}
                {lastUpdated && <>Last updated <time dateTime={lastUpdated.toISOString()}>
                  {lastUpdated.toLocaleTimeString()}
                </time></>}
              </>
            )}
          </span>
          <button type="button" className="btn btn-primary" disabled={busy}
            onClick={() => refresh()} style={busy ? { opacity: 0.75, cursor: 'wait' } : undefined}>
            <RefreshCw size={15} aria-hidden="true" /> {busy ? 'Refreshing…' : 'Refresh inventory'}
          </button>
        </div>
      </header>
      <div className="grid-equal">
        {sections.map((section) => (
          <InventorySection key={section.key} section={section} result={results[section.key]}
            retry={() => refresh([section])} />
        ))}
      </div>
    </section>
  );
}
