import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ProgressBar, StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

const NEXT_PO_STATUS = {
  scheduled: 'arrived',
  arrived: 'receiving',
  receiving: 'qc_pending',
  qc_pending: 'completed'
};

export default function PoTable({ pos = [], onReceive, onAdvance }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>PO ID</th>
            <th>Supplier</th>
            <th>SKU</th>
            <th>Dock</th>
            <th>Received</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {pos.map((po) => (
            <tr key={po.id}>
              <td><strong>{po.id}</strong></td>
              <td>{po.supplier}</td>
              <td>{po.skuId}</td>
              <td><code>{po.dockDoor}</code></td>
              <td style={{ minWidth: 150 }}>
                <div style={{ fontSize: 12, marginBottom: 4 }}>
                  {po.receivedQty} / {po.expectedQty} ({po.completionPct}%)
                </div>
                <ProgressBar value={po.completionPct} tone={po.completionPct === 100 ? 'success' : 'info'} />
              </td>
              <td><StatusBadge status={po.status} /></td>
              <td>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {po.receivedQty < po.expectedQty && ['arrived', 'receiving'].includes(po.status) && (
                    <button className="btn btn-sm" onClick={() => onReceive(po)}>Receive Batch</button>
                  )}
                  {NEXT_PO_STATUS[po.status] && (
                    <button className="btn btn-primary btn-sm" onClick={() => onAdvance(po)}>
                      {NEXT_PO_STATUS[po.status].replace('_', ' ')} <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {pos.length === 0 && (
            <tr><td colSpan={7} className="empty-state">No purchase orders match the current filter.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
