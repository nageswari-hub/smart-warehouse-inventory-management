import React, { useState } from 'react';
import { Copy, Check, Printer, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
export default function ExecutiveBriefingModal({ open, onClose, summary, zones = [], anomalies = [], health = null }) {
  const [copied, setCopied] = useState(false);
  if (!open || !summary) return null;
  const criticalZones = zones.filter((z) => z.utilizationPct >= 85 || z.tempWarning);
  const briefingText = [
    `SmartWMS Executive Briefing (${new Date().toLocaleDateString()})`,
    `Health Grade: ${health ? `${health.grade} (${health.score}/100)` : 'N/A'}`,
    `Inventory Value: $${summary.totalInventoryValue.toLocaleString()} (${summary.totalOnHandUnits.toLocaleString()} units)`,
    `Fill Rate: ${summary.fillRatePct}% | On-Time Shipping: ${summary.onTimeShipPct}%`,
    `Warehouse Utilization: ${summary.utilizationPct}%`,
    `Attention Required: ${summary.lowStockCount} low-stock SKUs, ${summary.exceptionOrders} order exceptions`,
    `Critical Zones: ${criticalZones.length > 0 ? criticalZones.map((z) => z.name).join(', ') : 'None'}`,
    `Detected Anomalies: ${anomalies.length}`
  ].join('\n');
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefingText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div className="inventory-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Executive Operations Briefing</h3>
            <p className="card-sub">Copy or print a structured leadership snapshot</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
          <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>Health Grade</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{health ? `${health.grade} (${health.score})` : 'â€”'}</div>
          </div>
          <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>Fill Rate</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{summary.fillRatePct}%</div>
          </div>
          <div style={{ padding: 10, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>Utilization</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{summary.utilizationPct}%</div>
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Zones Requiring Attention</div>
          {criticalZones.length === 0 ? (
            <div style={{ fontSize: 12.5, color: '#059669' }}>All zones operating within nominal capacity and temperature bounds.</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {criticalZones.map((z) => (
                <StatusBadge key={z.id} status={`${z.name} (${z.utilizationPct}%)`} tone="warning" />
              ))}
            </div>
          )}
        </div>
        <pre
          style={{
            background: '#0f172a',
            color: '#e2e8f0',
            padding: 12,
            borderRadius: 8,
            fontSize: 12,
            lineHeight: 1.5,
            overflowX: 'auto',
            margin: '0 0 14px'
          }}
        >
          {briefingText}
        </pre>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={13} /> Print
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleCopy}>
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Copied' : 'Copy Summary'}
          </button>
        </div>
      </div>
    </div>
  );
}
