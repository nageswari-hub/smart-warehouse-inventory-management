import React, { useState } from 'react';

export default function AdjustModal({ sku, onClose, onSubmit }) {
  const [delta, setDelta] = useState(10);
  const [reason, setReason] = useState('Cycle count adjustment');

  if (!sku) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(delta);
    if (!Number.isFinite(num) || num === 0) return;
    onSubmit(sku.id, num, reason.trim() || 'Manual adjustment');
  };

  return (
    <div className="inventory-modal-backdrop" onClick={onClose}>
      <div className="inventory-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="card-title" style={{ marginBottom: 4 }}>Adjust Stock — {sku.id}</h3>
        <p className="card-sub" style={{ marginBottom: 14 }}>{sku.name} (On hand: {sku.onHand})</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="input"
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            placeholder="Delta (e.g. 25 or -10)"
          />
          <input
            className="input"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for audit trail"
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Apply Adjustment</button>
          </div>
        </form>
      </div>
    </div>
  );
}
