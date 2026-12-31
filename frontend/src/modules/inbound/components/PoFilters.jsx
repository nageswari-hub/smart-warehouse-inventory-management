import React from 'react';

export default function PoFilters({ search, onSearchChange, statusFilter, onStatusChange }) {
  return (
    <div className="toolbar">
      <input
        className="input"
        placeholder="Search PO, supplier, SKU, dock..."
        style={{ minWidth: 230 }}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select className="select" value={statusFilter} onChange={(e) => onStatusChange(e.target.value)}>
        <option value="">All Statuses</option>
        <option value="scheduled">Scheduled</option>
        <option value="arrived">Arrived</option>
        <option value="receiving">Receiving</option>
        <option value="qc_pending">QC Pending</option>
        <option value="completed">Completed</option>
      </select>
    </div>
  );
}
