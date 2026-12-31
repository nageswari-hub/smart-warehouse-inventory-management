import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { inboundApi } from './api.js';
import InboundKpis from './components/InboundKpis.jsx';
import DockStrip from './components/DockStrip.jsx';
import PoFilters from './components/PoFilters.jsx';
import PoTable from './components/PoTable.jsx';
import CreatePoForm from './components/CreatePoForm.jsx';
import PutAwayTable from './components/PutAwayTable.jsx';
import PoStageChart from './components/PoStageChart.jsx';
import './styles.css';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const pendingPutAway = tasks.filter((t) => t.status !== 'completed').length;

  return (
    <div className="inbound-dashboard">
      {error && (
        <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button className="btn btn-sm" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <InboundKpis summary={summary} pendingPutAway={pendingPutAway} />

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Purchase Orders &amp; Dock Receiving</h3>
            <p className="card-sub">Receive units directly into inventory and advance POs through QC completion</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={14} /> {showCreate ? 'Cancel' : 'New PO'}
          </button>
        </div>

        <DockStrip pos={pos} />

        {showCreate && <CreatePoForm form={form} onChange={setForm} onSubmit={handleCreatePO} />}

        <PoFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        <PoTable pos={pos} onReceive={handleReceive} onAdvance={handleAdvancePO} />
      </div>

      <div className="grid-2">
        <PutAwayTable tasks={tasks} onUpdateStatus={handleTaskStatus} />
        <PoStageChart pos={pos} />
      </div>
    </div>
  );
}
