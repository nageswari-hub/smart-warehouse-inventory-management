import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { PackageCheck, Clock, ClipboardCheck, Layers, Plus, ArrowRight } from 'lucide-react';
import { KpiCard, ProgressBar, StatusBadge } from '../../components/ui/UiPrimitives.jsx';
import { inboundApi } from './api.js';

const NEXT_PO_STATUS = {
  scheduled: 'arrived',
  arrived: 'receiving',
  receiving: 'qc_pending',
  qc_pending: 'completed'
};

export default function InboundDashboard() {
  const [summary, setSummary] = useState(null);
  const [pos, setPos] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ supplier: '', skuId: 'SKU-1002', expectedQty: 150, dockDoor: 'DOCK-2' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [s, p, t] = await Promise.all([
        inboundApi.getSummary(),
        inboundApi.getPOs({ status: statusFilter, search }),
        inboundApi.getPutAwayTasks()
      ]);
      setSummary(s);
      setPos(p);
      setTasks(t);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, search]);

  const handleCreatePO = async (e) => {
    e.preventDefault();
    try {
      await inboundApi.createPO(form);
      setForm({ supplier: '', skuId: 'SKU-1002', expectedQty: 150, dockDoor: 'DOCK-2' });
      setShowCreate(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReceive = async (po) => {
    const remaining = Math.max(0, po.expectedQty - po.receivedQty);
    const qty = Math.min(remaining, Math.max(10, Math.ceil(remaining / 2)));
    if (qty <= 0) return;
    try {
      await inboundApi.receivePO(po.id, qty);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdvancePO = async (po) => {
    const next = NEXT_PO_STATUS[po.status];
    if (!next) return;
    try {
      await inboundApi.updatePOStatus(po.id, next, next === 'completed' ? 'passed' : undefined);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTaskStatus = async (taskId, nextStatus) => {
    try {
      await inboundApi.updatePutAwayTask(taskId, nextStatus);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !summary) {
    return (
      <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Failed to load inbound operations: {error}</span>
        <button className="btn btn-sm" onClick={loadData}>Retry</button>
      </div>
    );
  }
  if (loading && !summary) return <div className="empty-state">Loading inbound operations...</div>;
  if (!summary) return <div className="empty-state">No inbound data available.</div>;

  const statusChartData = ['scheduled', 'arrived', 'receiving', 'qc_pending', 'completed'].map((st) => ({
    status: st.replace('_', ' '),
    count: pos.filter((p) => p.status === st).length
  }));

  return (
    <div>
      {error && (
        <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button className="btn btn-sm" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <div className="kpi-grid">
        <KpiCard title="Open Purchase Orders" value={summary.openPOs} subtitle={`${summary.arriving} arriving / scheduled`} icon={PackageCheck} iconBg="#eff6ff" iconColor="#2563eb" />
        <KpiCard title="Pending Quality Check" value={summary.qcPending} subtitle="Awaiting QC sign-off" icon={ClipboardCheck} iconBg="#fffbeb" iconColor="#d97706" />
        <KpiCard title="Units Received" value={summary.totalReceived.toLocaleString()} subtitle={`of ${summary.totalExpected.toLocaleString()} expected`} icon={Layers} iconBg="#ecfdf5" iconColor="#059669" />
        <KpiCard title="Avg Dock-to-Stock" value={`${summary.avgDockToStockHours}h`} subtitle={`${summary.pendingPutAway} put-away tasks open`} icon={Clock} iconBg="#f0f9ff" iconColor="#0284c7" />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Purchase Orders &amp; Dock Receiving</h3>
            <p className="card-sub">Receive units directly into inventory and advance POs through QC completion</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={14} /> {showCreate ? 'Cancel' : 'New PO'}
          </button>
        </div>

        {showCreate && (
          <form className="form-grid" onSubmit={handleCreatePO}>
            <input className="input" placeholder="Supplier Name *" required value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            <input className="input" placeholder="SKU ID (e.g. SKU-1002)" required value={form.skuId} onChange={(e) => setForm({ ...form, skuId: e.target.value })} />
            <input className="input" type="number" min="1" placeholder="Expected Qty" required value={form.expectedQty} onChange={(e) => setForm({ ...form, expectedQty: Number(e.target.value) })} />
            <select className="select" value={form.dockDoor} onChange={(e) => setForm({ ...form, dockDoor: e.target.value })}>
              <option value="DOCK-1">DOCK-1</option>
              <option value="DOCK-2">DOCK-2</option>
              <option value="DOCK-3">DOCK-3</option>
              <option value="DOCK-4">DOCK-4</option>
            </select>
            <button type="submit" className="btn btn-primary">Create Purchase Order</button>
          </form>
        )}

        <div className="toolbar">
          <input className="input" placeholder="Search PO, supplier, SKU, dock..." style={{ minWidth: 230 }} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="arrived">Arrived</option>
            <option value="receiving">Receiving</option>
            <option value="qc_pending">QC Pending</option>
            <option value="completed">Completed</option>
          </select>
        </div>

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
                    <div style={{ fontSize: 12, marginBottom: 4 }}>{po.receivedQty} / {po.expectedQty} ({po.completionPct}%)</div>
                    <ProgressBar value={po.completionPct} tone={po.completionPct === 100 ? 'success' : 'info'} />
                  </td>
                  <td><StatusBadge status={po.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {po.receivedQty < po.expectedQty && po.status !== 'completed' && (
                        <button className="btn btn-sm" onClick={() => handleReceive(po)}>Receive Batch</button>
                      )}
                      {NEXT_PO_STATUS[po.status] && (
                        <button className="btn btn-primary btn-sm" onClick={() => handleAdvancePO(po)}>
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
      </div>

      <div className="grid-2">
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
                <tr><th>Task</th><th>PO / SKU</th><th>Qty</th><th>Target Bin</th><th>Assignee</th><th>Status</th><th>Action</th></tr>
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
                        <button className="btn btn-sm" onClick={() => handleTaskStatus(t.id, 'in_progress')}>Start</button>
                      )}
                      {t.status === 'in_progress' && (
                        <button className="btn btn-primary btn-sm" onClick={() => handleTaskStatus(t.id, 'completed')}>Complete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">PO Stage Distribution</h3>
              <p className="card-sub">Count of purchase orders per receiving stage</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" fontSize={12} stroke="#64748b" />
                <YAxis allowDecimals={false} fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="count" name="POs" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
