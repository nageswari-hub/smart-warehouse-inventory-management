import React from 'react';
import { StatusBadge } from '../../../components/ui/UiPrimitives.jsx';

export default function PutAwayTable({ tasks = [], onUpdateStatus }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Put-Away Task Queue</h3>
          <p className="card-sub">Move received pallets from dock staging to target bins</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>PO / SKU</th>
              <th>Qty</th>
              <th>Target Bin</th>
              <th>Assignee</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td><strong>{t.id}</strong></td>
                <td>{t.poId} / {t.skuId}</td>
                <td>{t.qty}</td>
                <td><code>{t.targetBin}</code></td>
                <td>{t.assignee}</td>
                <td><StatusBadge status={t.status} /></td>
                <td>
                  {t.status === 'pending' && (
                    <button className="btn btn-sm" onClick={() => onUpdateStatus(t.id, 'in_progress')}>
                      Start
                    </button>
                  )}
                  {t.status === 'in_progress' && (
                    <button className="btn btn-primary btn-sm" onClick={() => onUpdateStatus(t.id, 'completed')}>
                      Complete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr><td colSpan={7} className="empty-state">No put-away tasks queued.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
