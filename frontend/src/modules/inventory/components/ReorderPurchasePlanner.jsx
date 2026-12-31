import React, { useMemo, useState } from 'react';
import { Download, ShoppingCart } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function ReorderPurchasePlanner({ recommendations = [] }) {
  const [budgetCap, setBudgetCap] = useState(25000);
  const [onlyNeeded, setOnlyNeeded] = useState(true);
  const filtered = useMemo(() => {
    const base = onlyNeeded ? recommendations.filter((r) => r.needsOrder) : recommendations;
    let remaining = Math.max(0, Number(budgetCap) || 0);
    return base.map((item) => {
      const fitsBudget = item.estimatedSpend <= remaining;
      if (fitsBudget && item.needsOrder) {
        remaining -= item.estimatedSpend;
      }
      return { ...item, fitsBudget };
    });
  }, [recommendations, budgetCap, onlyNeeded]);
  const approvedSpend = filtered
    .filter((i) => i.needsOrder && i.fitsBudget)
    .reduce((sum, i) => sum + i.estimatedSpend, 0);
  const handleDownloadCsv = () => {
    const header = ['SKU', 'Name', 'Available', 'SuggestedROP', 'EOQ', 'RecommendedQty', 'EstimatedSpend', 'WithinBudget'];
    const rows = filtered.map((r) => [
      r.skuId,
      `"${String(r.skuName).replace(/"/g, '""')}"`,
      r.available,
      r.suggestedReorderPoint,
      r.eoq,
      r.recommendedQty,
      r.estimatedSpend,
      r.fitsBudget ? 'YES' : 'DEFER'
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reorder-purchase-plan.csv';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="card-header">
        <div>
          <h3 className="card-title">Reorder Budget Simulator</h3>
          <p className="card-sub">
            Approved spend within cap: <strong>${approvedSpend.toLocaleString()}</strong> / ${Number(budgetCap).toLocaleString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            className="input"
            type="number"
            min="0"
            step="500"
            style={{ width: 120 }}
            value={budgetCap}
            onChange={(e) => setBudgetCap(e.target.value)}
            aria-label="Budget cap"
          />
          <button className="btn btn-sm" onClick={() => setOnlyNeeded((v) => !v)}>
            <ShoppingCart size={13} /> {onlyNeeded ? 'Reorder Only' : 'Show All'}
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleDownloadCsv}>
            <Download size={13} /> Export Plan
          </button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Available</th>
              <th>New ROP</th>
              <th>Order Qty</th>
              <th>Est. Spend</th>
              <th>Budget Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.skuId}>
                <td><strong>{r.skuId}</strong></td>
                <td>{r.skuName}</td>
                <td>{r.available}</td>
                <td>{r.suggestedReorderPoint}</td>
                <td>{r.recommendedQty}</td>
                <td>${r.estimatedSpend.toLocaleString()}</td>
                <td>
                  {!r.needsOrder ? (
                    <StatusBadge status="healthy" />
                  ) : (
                    <StatusBadge status={r.fitsBudget ? 'approved' : 'deferred'} tone={r.fitsBudget ? 'success' : 'warning'} />
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="empty-state">No SKUs require reordering under current settings.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
