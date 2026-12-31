import React, { useMemo, useState } from 'react';
import { Calculator, ClipboardList } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function CycleCountPanel({ schedule = [], recommendations = [] }) {
  const [counts, setCounts] = useState({});
  const liveVariances = useMemo(() => {
    return schedule
      .filter((row) => counts[row.skuId] !== undefined && counts[row.skuId] !== '')
      .map((row) => {
        const physical = Math.max(0, Number(counts[row.skuId]) || 0);
        const diff = physical - row.bookQty;
        const pct = row.bookQty === 0 ? (physical === 0 ? 0 : 100) : Number(((diff / row.bookQty) * 100).toFixed(1));
        return { skuId: row.skuId, diff, pct, status: Math.abs(pct) > 5 ? 'critical' : diff === 0 ? 'healthy' : 'warning' };
      });
  }, [schedule, counts]);
  const urgentCount = schedule.filter((s) => s.priority === 'urgent').length;
  const orderNeeded = recommendations.filter((r) => r.needsOrder);
  const totalSpend = orderNeeded.reduce((sum, r) => sum + r.estimatedSpend, 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">ABC Cycle Count Schedule</h3>
              <p className="card-sub">{urgentCount} urgent counts due â€¢ Enter physical counts to preview variance</p>
            </div>
            <ClipboardList size={18} color="#047857" />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Bin</th>
                  <th>Class</th>
                  <th>Due</th>
                  <th>Book</th>
                  <th>Physical Count</th>
                  <th>Variance</th>
                </tr>
              </thead>
              <tbody>
                {schedule.slice(0, 8).map((row) => {
                  const v = liveVariances.find((x) => x.skuId === row.skuId);
                  return (
                    <tr key={row.skuId}>
                      <td><strong>{row.skuId}</strong></td>
                      <td><code>{row.bin}</code></td>
                      <td><StatusBadge status={row.priority} /></td>
                      <td>{row.dueDate}</td>
                      <td>{row.bookQty}</td>
                      <td>
                        <input
                          className="input"
                          type="number"
                          min="0"
                          style={{ width: 84, padding: '4px 8px' }}
                          placeholder={String(row.bookQty)}
                          value={counts[row.skuId] ?? ''}
                          onChange={(e) => setCounts({ ...counts, [row.skuId]: e.target.value })}
                        />
                      </td>
                      <td>
                        {v ? (
                          <span style={{ color: v.diff === 0 ? '#059669' : '#dc2626', fontWeight: 600 }}>
                            {v.diff > 0 ? `+${v.diff}` : v.diff} ({v.pct}%)
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>â€”</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">EOQ &amp; Safety Stock Optimizer</h3>
              <p className="card-sub">
                {orderNeeded.length} SKUs recommended to reorder â€¢ Est. spend ${totalSpend.toLocaleString()}
              </p>
            </div>
            <Calculator size={18} color="#2563eb" />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Avail</th>
                  <th>Safety</th>
                  <th>New ROP</th>
                  <th>EOQ</th>
                  <th>Order Qty</th>
                </tr>
              </thead>
              <tbody>
                {recommendations.slice(0, 8).map((r) => (
                  <tr key={r.skuId}>
                    <td><strong>{r.skuId}</strong></td>
                    <td>{r.available}</td>
                    <td>{r.safetyStock}</td>
                    <td>{r.suggestedReorderPoint}</td>
                    <td>{r.eoq}</td>
                    <td>
                      {r.needsOrder ? (
                        <span className="badge badge-danger">+{r.recommendedQty}</span>
                      ) : (
                        <span className="badge badge-success">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
