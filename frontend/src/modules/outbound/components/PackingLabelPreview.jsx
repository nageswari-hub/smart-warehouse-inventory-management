import React from 'react';
import { Package, Printer, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';
function buildBarcodeBars(seedText = 'SMARTWMS') {
  const bars = [];
  for (let i = 0; i < seedText.length; i += 1) {
    const code = seedText.charCodeAt(i);
    bars.push((code % 3) + 1);
    bars.push(((code >> 2) % 2) + 1);
  }
  return bars;
}
export default function PackingLabelPreview({ order, dispatch, onClose }) {
  if (!order) return null;
  const tracking = dispatch?.trackingNo || `${(order.carrier || 'FX').slice(0, 2).toUpperCase()}-${order.id.replace(/\D/g, '').padStart(6, '0')}`;
  const estWeightKg = Math.max(0.8, Number(((order.qty || 1) * 0.45).toFixed(1)));
  const bars = buildBarcodeBars(tracking);
  let cursorX = 8;
  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div className="inventory-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} color="#b45309" />
            <div>
              <h3 className="card-title">Shipping Label Preview</h3>
              <p className="card-sub">Order {order.id} â€¢ {order.carrier}</p>
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <div style={{ border: '2px solid #0f172a', borderRadius: 8, padding: 14, background: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: 8, marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b' }}>CARRIER</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{order.carrier}</div>
            </div>
            <StatusBadge status={order.priority} />
          </div>
          <div style={{ marginBottom: 10, fontSize: 13 }}>
            <div style={{ fontSize: 11, color: '#64748b' }}>SHIP TO</div>
            <strong>{order.customer}</strong>
            <div style={{ color: '#475569' }}>Channel: {order.channel} â€¢ Dock: {dispatch?.dockDoor || 'OUT-1'}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, marginBottom: 12, padding: 8, background: '#f8fafc', borderRadius: 6 }}>
            <div><strong>SKU:</strong> {order.skuId}</div>
            <div><strong>Qty:</strong> {order.qty} units</div>
            <div><strong>Est. Weight:</strong> {estWeightKg} kg</div>
            <div><strong>Order Value:</strong> ${Number(order.value || 0).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: 'center', borderTop: '1px solid #cbd5e1', paddingTop: 10 }}>
            <svg width="240" height="46" viewBox="0 0 240 46" aria-label={`Barcode ${tracking}`}>
              {bars.map((width, idx) => {
                const x = cursorX;
                cursorX += width * 3 + 2;
                if (x > 230) return null;
                return <rect key={`${idx}-${x}`} x={x} y={2} width={width * 2} height={38} fill="#0f172a" />;
              })}
            </svg>
            <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em' }}>
              {tracking}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
          <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={13} /> Print Label
          </button>
        </div>
      </div>
    </div>
  );
}
