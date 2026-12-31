import React, { useState } from 'react';
import { ClipboardCheck, X } from 'lucide-react';
const DEFAULT_CHECKS = [
  { key: 'seal', label: 'Trailer seal intact and matches ASN manifest' },
  { key: 'palletCount', label: 'Pallet / carton count matches expected PO quantity' },
  { key: 'packaging', label: 'Outer packaging dry with no crush or puncture damage' },
  { key: 'temperature', label: 'Cold-chain / ambient temperature within acceptable range' },
  { key: 'barcode', label: 'GS1 / barcode labels scan cleanly at receiving dock' }
];
export default function ReceivingChecklistDrawer({ po, onClose, onConfirm }) {
  const [checked, setChecked] = useState({});
  const [inspector, setInspector] = useState('QC Lead');
  const [notes, setNotes] = useState('');
  if (!po) return null;
  const passedCount = DEFAULT_CHECKS.filter((c) => Boolean(checked[c.key])).length;
  const allPassed = passedCount === DEFAULT_CHECKS.length;
  const toggleCheck = (key) => {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      poId: po.id,
      inspector: inspector.trim() || 'QC Lead',
      qcStatus: allPassed ? 'passed' : 'failed',
      passedCount,
      totalChecks: DEFAULT_CHECKS.length,
      notes: notes.trim()
    });
  };
  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div className="inventory-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ClipboardCheck size={18} color="#0369a1" />
            <div>
              <h3 className="card-title">QC Receiving Checklist â€” {po.id}</h3>
              <p className="card-sub">{po.supplier} â€¢ {passedCount}/{DEFAULT_CHECKS.length} checks passed</p>
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}><X size={14} /></button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {DEFAULT_CHECKS.map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 9,
                padding: '8px 10px',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                background: checked[item.key] ? '#ecfdf5' : '#f8fafc',
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(checked[item.key])}
                onChange={() => toggleCheck(item.key)}
                style={{ marginTop: 2 }}
              />
              <span>{item.label}</span>
            </label>
          ))}
          <input
            className="input"
            placeholder="Inspector name"
            value={inspector}
            onChange={(e) => setInspector(e.target.value)}
          />
          <textarea
            className="input"
            rows={2}
            placeholder="Discrepancy or damage notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">
              {allPassed ? 'Pass QC & Continue' : 'Record QC Failure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
