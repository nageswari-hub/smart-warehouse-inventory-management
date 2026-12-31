import React, { useId, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn, Trophy } from 'lucide-react';

const classes = [
  { key: 'A', label: 'Class A', description: 'High value', color: '#1d4ed8' },
  { key: 'B', label: 'Class B', description: 'Medium value', color: '#7e22ce' },
  { key: 'C', label: 'Class C', description: 'Lower value', color: '#047857' },
  { key: 'Unclassified', label: 'Unclassified', description: 'No assigned class', color: '#475569' }
];
const metrics = { totalValue: 'Inventory Value', skuCount: 'SKU Count', totalUnits: 'Stock Units' };
const usd = { style: 'currency', currency: 'USD' };
const money = new Intl.NumberFormat('en-US', usd);
const number = new Intl.NumberFormat('en-US');
const compact = { notation: 'compact', maximumFractionDigits: 1 };
const axisMoney = new Intl.NumberFormat('en-US', { ...usd, ...compact, minimumFractionDigits: 0 });
const axisNumber = new Intl.NumberFormat('en-US', compact);
const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

const styles = `
  .abc-chart { min-width: 0; container: abc-chart / inline-size; overflow-wrap: anywhere; }
  .abc-chart .card-header, .abc-chart .card-title, .abc-chart .valuation, .abc-chart .leader {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  }
  .abc-chart .select { max-width: 100%; }
  .abc-chart .valuation { justify-content: space-between; margin: 16px 0; }
  .abc-chart .valuation strong { display: block; font-size: 23px; font-variant-numeric: tabular-nums; }
  .abc-chart .leader { font-size: 12px; color: var(--text-secondary); font-weight: 600; }
  .abc-chart .plot { width: 100%; height: 252px; overflow: clip; }
  .abc-chart .legend { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(min(130px,100%),1fr)); padding: 0; margin: 10px 0 0; list-style: none; }
  .abc-chart .legend li { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px; font-size: 12px; color: var(--text-secondary); }
  .abc-chart .legend .top-value { border-color: var(--class-color); box-shadow: inset 0 2px var(--class-color); }
  .abc-chart .legend strong, .abc-chart .tooltip strong { color: var(--class-color); }
  .abc-chart .legend strong::before { content: ''; background: currentColor; display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 6px; }
  .abc-chart .legend b { display: block; color: var(--text-primary); margin: 8px 0 3px; font-size: 14px; }
  .abc-chart .tooltip { padding: 12px; width: min(235px, 86cqi); border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border); box-shadow: var(--shadow); font-size: 12px; color: var(--text-secondary); }
  .abc-chart .tooltip dl { display: grid; grid-template-columns: 1fr auto; gap: 6px; margin: 9px 0 0; }
  .abc-chart .tooltip dd { margin: 0; text-align: right; font-weight: 600; color: var(--text-primary); }
  .abc-chart .placeholder { display: flex; height: 230px; gap: 12%; padding: 30px 10%; align-items: end; }
  .abc-chart .placeholder div { min-width: 0; flex: 1; height: 100%; }
  @container abc-chart (max-width: 450px) {
    .abc-chart .legend { grid-template-columns: 1fr; }
    .abc-chart .plot { height: 220px; }
    .abc-chart .select { width: 100%; }
  }
`;

function amount(value) {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function summarize(summary) {
  const records = new Map();
  for (const item of Array.isArray(summary) ? summary : []) {
    if (item) records.set(item.abcClass, item);
  }
  const rows = classes.filter(({ key }) => key !== 'Unclassified' || records.has(key)).map(group => {
    const item = records.get(group.key);
    return {
      ...group,
      totalValue: amount(item?.totalValue),
      skuCount: amount(item?.skuCount),
      totalUnits: amount(item?.totalUnits)
    };
  });
  const total = rows.reduce((sum, row) => sum + row.totalValue, 0);
  const highest = Math.max(...rows.map(row => row.totalValue));
  const data = rows.map(row => {
    const item = records.get(row.key);
    return {
      ...row,
      isLeader: highest > 0 && row.totalValue === highest,
      share: total ? amount(row.totalValue / total * 100) : 0,
      average: row.skuCount ? amount(item?.averageValuePerSku ?? (row.totalValue / row.skuCount)) : 0
    };
  });
  return {
    data, total,
    leaders: data.filter(row => row.isLeader).map(row => row.label),
    hasData: data.some(row => row.totalValue || row.skuCount || row.totalUnits)
  };
}

function ClassTooltip({ active, payload }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="tooltip" style={{ '--class-color': row.color }}>
      <strong>{row.label}</strong>
      <dl>
        <dt>Inventory value</dt><dd>{money.format(row.totalValue)}</dd>
        <dt>SKUs</dt><dd>{number.format(row.skuCount)}</dd>
        <dt>Stock units</dt><dd>{number.format(row.totalUnits)}</dd>
        <dt>Value share</dt><dd>{percent.format(row.share)}%</dd>
        <dt>Average per SKU</dt><dd>{money.format(row.average)}</dd>
      </dl>
    </div>
  );
}

export default function AbcChart({ summary, loading = false }) {
  const heading = useId();
  const [metric, setMetric] = useState('totalValue');
  const [plotWidth, setPlotWidth] = useState(0);
  const { data, total, leaders, hasData } = useMemo(() => summarize(summary), [summary]);
  const valueMode = metric === 'totalValue';
  const format = valueMode ? money : number;
  const axis = valueMode ? axisMoney : axisNumber;
  const animate = typeof window !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return (
    <section className="card abc-chart" aria-labelledby={heading} aria-busy={loading}>
      <style>{styles}</style>
      <header className="card-header">
        <h3 className="card-title" id={heading}>
          <ChartColumn size={17} aria-hidden="true" /> ABC inventory analysis
        </h3>
        <select className="select" value={metric} aria-label="Chart metric"
          disabled={!hasData} onChange={event => setMetric(event.target.value)}>
          {Object.entries(metrics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </header>
      {loading && <p role="status" className="card-sub">{hasData ? 'Refreshing summary…' : 'Loading summary…'}</p>}
      {!hasData ? loading ? (
        <div className="placeholder" aria-hidden="true">
          <div className="progress-bar" /><div className="progress-bar" /><div className="progress-bar" />
        </div>
      ) : (
        <div className="empty-state">No inventory to summarize for these classifications.</div>
      ) : (
        <>
          <div className="valuation">
            <div>
              <span className="card-sub">Total inventory value</span>
              <strong>{money.format(total)}</strong>
            </div>
            {leaders.length > 0 && (
              <span className="leader"><Trophy size={15} aria-hidden="true" /> Highest value: {leaders.join(', ')}</span>
            )}
          </div>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%" onResize={width => setPlotWidth(Math.round(width))}>
              {/* Reset stale hover coordinates when the container changes width. */}
              <BarChart key={plotWidth} data={data} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}
                accessibilityLayer aria-label={metrics[metric] + ' by ABC classification'}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={9}
                  tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
                  tickFormatter={label => label === 'Unclassified' ? 'Other' : label} interval={0} />
                <YAxis width={58} axisLine={false} tickLine={false} tickMargin={8}
                  allowDecimals={false} tickFormatter={axis.format}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip content={<ClassTooltip />} cursor={{ fill: 'var(--bg-page)' }}
                  position={plotWidth < 520 ? { x: Math.max(0, (plotWidth - 235) / 2) } : undefined} />
                <Bar dataKey={metric} name={metrics[metric]} radius={[6, 6, 0, 0]} maxBarSize={82}
                  isAnimationActive={animate} animationDuration={400} animationEasing="ease-out">
                  {data.map(row => <Cell key={row.key} fill={row.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="legend" aria-label={metrics[metric] + ' and share of inventory value'} aria-live="polite">
            {data.map(row => (
              <li key={row.key} className={row.isLeader ? 'top-value' : undefined}
                style={{ '--class-color': row.color }}>
                <strong>{row.label}</strong>
                <div className="card-sub">{row.description}</div>
                <b>{format.format(row[metric])}{metric === 'skuCount' ? ' SKUs' : metric === 'totalUnits' ? ' units' : ''}</b>
                {percent.format(row.share)}% of value
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
