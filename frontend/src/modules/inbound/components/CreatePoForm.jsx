import React from 'react';

export default function CreatePoForm({ form, onChange, onSubmit }) {
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <input
        className="input"
        placeholder="Supplier Name *"
        required
        value={form.supplier}
        onChange={(e) => onChange({ ...form, supplier: e.target.value })}
      />
      <input
        className="input"
        placeholder="SKU ID (e.g. SKU-1002)"
        required
        value={form.skuId}
        onChange={(e) => onChange({ ...form, skuId: e.target.value })}
      />
      <input
        className="input"
        type="number"
        min="1"
        placeholder="Expected Qty"
        required
        value={form.expectedQty}
        onChange={(e) => onChange({ ...form, expectedQty: Number(e.target.value) })}
      />
      <select
        className="select"
        value={form.dockDoor}
        onChange={(e) => onChange({ ...form, dockDoor: e.target.value })}
      >
        <option value="DOCK-1">DOCK-1</option>
        <option value="DOCK-2">DOCK-2</option>
        <option value="DOCK-3">DOCK-3</option>
        <option value="DOCK-4">DOCK-4</option>
      </select>
      <button type="submit" className="btn btn-primary">Create Purchase Order</button>
    </form>
  );
}
