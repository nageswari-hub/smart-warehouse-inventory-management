import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Truck, Clock, AlertTriangle, Package, Plus, ArrowRight } from 'lucide-react';
import { KpiCard, StatusBadge } from '../../components/ui/UiPrimitives.jsx';
import { outboundApi } from './api.js';

const PAGE_SIZE = 10;

const NEXT_ORDER_STATUS = {
  pending: 'picking',
  picking: 'packing',
  packing: 'ready_to_ship',
  ready_to_ship: 'shipped'
};

export default function OutboundDashboard() {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [dispatchStatusFilter, setDispatchStatusFilter] = useState('');
  const [dispatchSearch, setDispatchSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState('orders');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedDispatch, setSelectedDispatch] = useState(null);
  const [form, setForm] = useState({ customer: '', skuId: 'SKU-1001', qty: 5, priority: 'high', carrier: 'FedEx Ground' });
  const [error, setError] = useState('');
  const [sectionErrors, setSectionErrors] = useState({ summary: '', orders: '', dispatches: '' });
  const [successMessage, setSuccessMessage] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [updatingDispatchId, setUpdatingDispatchId] = useState(null);
  const [ordersPage, setOrdersPage] = useState(1);
  const [dispatchesPage, setDispatchesPage] = useState(1);

  const loadData = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      setError('');
      const [sRes, oRes, dRes] = await Promise.allSettled([
        outboundApi.getSummary(),
        outboundApi.getOrders({ status: statusFilter, priority: priorityFilter, search }),
        outboundApi.getDispatches()
      ]);
      const nextErrors = { summary: '', orders: '', dispatches: '' };
      if (sRes.status === 'fulfilled') setSummary(sRes.value);
      else nextErrors.summary = sRes.reason?.message || 'Failed to load KPI summary.';
      if (oRes.status === 'fulfilled') setOrders(oRes.value);
      else nextErrors.orders = oRes.reason?.message || 'Failed to load sales orders.';
      if (dRes.status === 'fulfilled') setDispatches(dRes.value);
      else nextErrors.dispatches = dRes.reason?.message || 'Failed to load dispatches.';
      setSectionErrors(nextErrors);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setOrdersPage(1);
    loadData();
  }, [statusFilter, priorityFilter, search]);

  useEffect(() => {
    setDispatchesPage(1);
  }, [dispatchStatusFilter, dispatchSearch]);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    try {
      await outboundApi.createOrder(form);
      setForm({ customer: '', skuId: 'SKU-1001', qty: 5, priority: 'high', carrier: 'FedEx Ground' });
      setShowCreate(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdvance = async (order) => {
    const next = NEXT_ORDER_STATUS[order.status];
    if (!next || updatingOrderId) return;
    setUpdatingOrderId(order.id);
    try {
      await outboundApi.updateOrderStatus(order.id, next, order.picker || 'M. Crew');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleExportOrdersCsv = () => {
    if (orders.length === 0) {
      setError('No sales orders to export.');
      return;
    }
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Order ID', 'Customer', 'Items', 'Status', 'Created Date'];
    const rows = orders.map((o) => [
      o.id,
      o.customer,
      `${o.skuId} x ${o.qty}`,
      o.status,
      o.createdAt || o.slaCutoff || ''
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `outbound-orders-${dateStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDispatchesCsv = () => {
    if (filteredDispatches.length === 0) {
      setError('No dispatches to export.');
      return;
    }
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Dispatch ID', 'Order ID', 'Destination', 'Status', 'Created Date'];
    const rows = filteredDispatches.map((d) => [
      d.id,
      d.orderId,
      d.dockDoor || d.carrier || '',
      d.status,
      d.scheduledAt || ''
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `outbound-dispatches-${dateStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDispatchStatus = async (id, status) => {
    if (!status || updatingDispatchId) return;
    const confirmed = window.confirm(`Update dispatch ${id} status to "${status.replace(/_/g, ' ')}"?`);
    if (!confirmed) return;
    setUpdatingDispatchId(id);
    try {
      setError('');
      setSuccessMessage('');
      await outboundApi.updateDispatchStatus(id, status);
      setSuccessMessage(`Dispatch ${id} updated to ${status.replace(/_/g, ' ')}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingDispatchId(null);
    }
  };

  if (!summary) {
    return (
      <div aria-busy="true" aria-label="Loading outbound fulfillment">
        <div className="kpi-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card" style={{ height: 96, background: '#f1f5f9', borderColor: '#e2e8f0' }} />
          ))}
        </div>
        <div className="card" style={{ height: 280, background: '#f1f5f9', borderColor: '#e2e8f0' }} />
      </div>
    );
  }

  const pipelineData = [
    { stage: 'Pending', count: summary.pending },
    { stage: 'Picking', count: summary.picking },
    { stage: 'Packing', count: summary.packing },
    { stage: 'Ready', count: summary.ready_to_ship },
    { stage: 'Shipped', count: summary.shipped },
    { stage: 'Exception', count: summary.exception }
  ];

  const dispatchQuery = dispatchSearch.trim().toLowerCase();
  const filteredDispatches = dispatches.filter((d) => {
    if (dispatchStatusFilter && d.status !== dispatchStatusFilter) return false;
    if (dispatchQuery) {
      const idMatch = (d.id || '').toLowerCase().includes(dispatchQuery);
      const orderMatch = (d.orderId || '').toLowerCase().includes(dispatchQuery);
      if (!idMatch && !orderMatch) return false;
    }
    return true;
  });

  const hasOrderFilters = Boolean(statusFilter || priorityFilter || search);
  const hasDispatchFilters = Boolean(dispatchStatusFilter || dispatchSearch);

  const ordersTotalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const safeOrdersPage = Math.min(ordersPage, ordersTotalPages);
  const paginatedOrders = orders.slice((safeOrdersPage - 1) * PAGE_SIZE, safeOrdersPage * PAGE_SIZE);

  const dispatchesTotalPages = Math.max(1, Math.ceil(filteredDispatches.length / PAGE_SIZE));
  const safeDispatchesPage = Math.min(dispatchesPage, dispatchesTotalPages);
  const paginatedDispatches = filteredDispatches.slice((safeDispatchesPage - 1) * PAGE_SIZE, safeDispatchesPage * PAGE_SIZE);

  return (
    <div style={{ minWidth: 0, maxWidth: '100%', overflowX: 'hidden' }}>
      <div className="card-header" style={{ marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="card-title" style={{ fontSize: 22 }}>Outbound Fulfillment</h2>
          <p className="card-sub">Manage sales orders, picking waves, and carrier dispatches</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={refreshing}
            onClick={loadData}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'orders' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'dispatches' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('dispatches')}
          >
            Dispatches ({dispatches.length})
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {(sectionErrors.summary || sectionErrors.orders || sectionErrors.dispatches) && (
        <div
          className="error-banner"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
        >
          <div>
            {sectionErrors.summary && <div>KPI Error: {sectionErrors.summary}</div>}
            {sectionErrors.orders && <div>Orders Error: {sectionErrors.orders}</div>}
            {sectionErrors.dispatches && <div>Dispatches Error: {sectionErrors.dispatches}</div>}
          </div>
          <button type="button" className="btn btn-sm" disabled={refreshing} onClick={loadData}>
            Retry
          </button>
        </div>
      )}
      {successMessage && (
        <div
          role="status"
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 8,
            background: '#ecfdf5',
            color: '#065f46',
            border: '1px solid #a7f3d0',
            fontSize: 13.5
          }}
        >
          {successMessage}
        </div>
      )}

      <div className="kpi-grid">
        <KpiCard
          title="Total Orders"
          value={summary.totalOrders ?? 0}
          subtitle={summary.totalOrders ? `$${(summary.totalValue || 0).toLocaleString()} total pipeline value` : 'No outbound orders yet'}
          icon={Package}
          iconBg="#eff6ff"
          iconColor="#2563eb"
        />
        <KpiCard
          title="Pending Orders"
          value={summary.pending ?? 0}
          subtitle={`${summary.exception ?? 0} exceptions / backorders`}
          icon={Clock}
          iconBg="#fefce8"
          iconColor="#ca8a04"
        />
        <KpiCard
          title="Dispatched Orders"
          value={summary.shipped ?? 0}
          subtitle={`${summary.activeDispatches ?? 0} active carrier dispatches`}
          icon={Truck}
          iconBg="#ecfdf5"
          iconColor="#059669"
        />
        <KpiCard
          title="SLA Risks (<3h)"
          value={summary.slaAtRisk ?? 0}
          subtitle={summary.slaAtRisk ? 'Prioritize pick/pack waves' : 'All orders on track'}
          icon={AlertTriangle}
          iconBg="#fef2f2"
          iconColor="#dc2626"
        />
      </div>

      {activeTab === 'orders' && (
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Sales Order Fulfillment Pipeline</h3>
            <p className="card-sub">Advance orders from Pending → Picking → Packing → Ready to Ship → Shipped</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" disabled={orders.length === 0} onClick={handleExportOrdersCsv}>
              Export CSV
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate((v) => !v)}>
              <Plus size={14} /> {showCreate ? 'Cancel' : 'New Order'}
            </button>
          </div>
        </div>

        {showCreate && (
          <form className="form-grid" onSubmit={handleCreateOrder}>
            <input className="input" placeholder="Customer Name *" required value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} />
            <input className="input" placeholder="SKU ID (e.g. SKU-1001)" required value={form.skuId} onChange={(e) => setForm({ ...form, skuId: e.target.value })} />
            <input className="input" type="number" min="1" placeholder="Quantity" required value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} />
            <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
            </select>
            <input className="input" placeholder="Carrier" value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} />
            <button type="submit" className="btn btn-primary">Create Order</button>
          </form>
        )}

        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { label: 'All', value: '' },
              { label: 'Pending', value: 'pending' },
              { label: 'Picking', value: 'picking' },
              { label: 'Packed', value: 'packing' },
              { label: 'Dispatched', value: 'shipped' }
            ].map((item) => (
              <button
                key={item.value || 'all'}
                type="button"
                className={`btn btn-sm ${statusFilter === item.value ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input className="input" placeholder="Search order ID, customer, carrier, SKU..." style={{ flex: '1 1 200px', maxWidth: 280 }} value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && (
            <button type="button" className="btn btn-sm" onClick={() => setSearch('')}>
              Clear
            </button>
          )}
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Stages</option>
            <option value="pending">Pending</option>
            <option value="picking">Picking</option>
            <option value="packing">Packing</option>
            <option value="ready_to_ship">Ready to Ship</option>
            <option value="shipped">Shipped</option>
            <option value="exception">Exception</option>
          </select>
          <select className="select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
          </select>
        </div>

        <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>SKU / Qty</th>
                <th>Priority</th>
                <th>Carrier</th>
                <th>SLA Cutoff</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    <div>
                      {hasOrderFilters
                        ? 'No sales orders match your current search or filters.'
                        : 'No sales orders yet. Create a new order to get started.'}
                    </div>
                    {hasOrderFilters && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={() => {
                          setStatusFilter('');
                          setPriorityFilter('');
                          setSearch('');
                        }}
                      >
                        Clear Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.id}</strong></td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#0f172a' }}>{o.customer}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.channel} • ${o.value.toLocaleString()}</div>
                    </td>
                    <td>{o.skuId} × {o.qty}</td>
                    <td><StatusBadge status={o.priority} /></td>
                    <td>{o.carrier}</td>
                    <td>
                      <div>{new Date(o.slaCutoff).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: 4,
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: o.slaAtRisk ? '#fef2f2' : '#ecfdf5',
                          color: o.slaAtRisk ? '#dc2626' : '#059669'
                        }}
                      >
                        {o.slaAtRisk ? 'At Risk' : 'Safe'}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                      {o.note && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{o.note}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-sm" onClick={() => setSelectedOrder(o)}>
                          View Details
                        </button>
                        {NEXT_ORDER_STATUS[o.status] && (
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={updatingOrderId === o.id}
                            onClick={() => handleAdvance(o)}
                          >
                            {updatingOrderId === o.id ? 'Updating...' : NEXT_ORDER_STATUS[o.status].replace(/_/g, ' ')} <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 13 }}>
          <span style={{ color: '#64748b' }}>Page {safeOrdersPage} of {ordersTotalPages}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" disabled={safeOrdersPage <= 1} onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}>
              Previous
            </button>
            <button type="button" className="btn btn-sm" disabled={safeOrdersPage >= ordersTotalPages} onClick={() => setOrdersPage((p) => Math.min(ordersTotalPages, p + 1))}>
              Next
            </button>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'dispatches' && (
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Carrier Dispatch Queue</h3>
              <p className="card-sub">Staged trailers, tracking numbers, and delivery updates</p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              disabled={filteredDispatches.length === 0}
              onClick={handleExportDispatchesCsv}
            >
              Export CSV
            </button>
          </div>
          <div className="toolbar" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { label: 'All', value: '' },
                { label: 'Staged', value: 'staged' },
                { label: 'In Transit', value: 'in_transit' },
                { label: 'Delivered', value: 'delivered' }
              ].map((item) => (
                <button
                  key={item.value || 'all'}
                  type="button"
                  className={`btn btn-sm ${dispatchStatusFilter === item.value ? 'btn-primary' : ''}`}
                  onClick={() => setDispatchStatusFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              className="input"
              placeholder="Search dispatch ID or order ID..."
              style={{ flex: '1 1 200px', maxWidth: 260 }}
              value={dispatchSearch}
              onChange={(e) => setDispatchSearch(e.target.value)}
            />
            {dispatchSearch && (
              <button type="button" className="btn btn-sm" onClick={() => setDispatchSearch('')}>
                Clear
              </button>
            )}
          </div>
          <div className="table-wrap" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table>
              <thead>
                <tr><th>Dispatch</th><th>Order</th><th>Carrier</th><th>Tracking</th><th>Door</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {paginatedDispatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      <div>
                        {hasDispatchFilters
                          ? 'No dispatches match your current search or status filter.'
                          : 'No dispatches yet. Dispatches appear automatically when orders ship.'}
                      </div>
                      {hasDispatchFilters && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={() => {
                            setDispatchStatusFilter('');
                            setDispatchSearch('');
                          }}
                        >
                          Clear Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedDispatches.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.id}</strong></td>
                      <td>{d.orderId}</td>
                      <td>{d.carrier}</td>
                      <td><code>{d.trackingNo}</code></td>
                      <td>{d.dockDoor}</td>
                      <td><StatusBadge status={d.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-sm" onClick={() => setSelectedDispatch(d)}>
                            View Details
                          </button>
                          <select
                            className="select"
                            aria-label={`Update status for ${d.id}`}
                            disabled={updatingDispatchId === d.id}
                            value={d.status}
                            onChange={(e) => handleDispatchStatus(d.id, e.target.value)}
                            style={{ padding: '4px 8px', fontSize: 12.5 }}
                          >
                            <option value="staged">Staged</option>
                            <option value="in_transit">In Transit</option>
                            <option value="delivered">Delivered</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 13 }}>
            <span style={{ color: '#64748b' }}>Page {safeDispatchesPage} of {dispatchesTotalPages}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-sm" disabled={safeDispatchesPage <= 1} onClick={() => setDispatchesPage((p) => Math.max(1, p - 1))}>
                Previous
              </button>
              <button type="button" className="btn btn-sm" disabled={safeDispatchesPage >= dispatchesTotalPages} onClick={() => setDispatchesPage((p) => Math.min(dispatchesTotalPages, p + 1))}>
                Next
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Fulfillment Stage Counts</h3>
              <p className="card-sub">Live order distribution across outbound stages</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" fontSize={12} stroke="#64748b" />
                <YAxis allowDecimals={false} fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="count" name="Orders" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: 16
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 480 }}
          >
            <div className="card-header">
              <div>
                <h3 className="card-title">Order Details: {selectedOrder.id}</h3>
                <p className="card-sub">{selectedOrder.customer}</p>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setSelectedOrder(null)}>
                Close
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
              <div><strong>Order ID:</strong> {selectedOrder.id}</div>
              <div><strong>Customer:</strong> {selectedOrder.customer}</div>
              <div><strong>Item / SKU:</strong> {selectedOrder.skuName || selectedOrder.skuId} ({selectedOrder.skuId})</div>
              <div><strong>Quantity:</strong> {selectedOrder.qty}</div>
              <div><strong>Status:</strong> <StatusBadge status={selectedOrder.status} /></div>
              <div><strong>Priority:</strong> <StatusBadge status={selectedOrder.priority} /></div>
              <div><strong>Carrier:</strong> {selectedOrder.carrier}</div>
              <div>
                <strong>Created / SLA Cutoff:</strong>{' '}
                {selectedOrder.createdAt
                  ? new Date(selectedOrder.createdAt).toLocaleString()
                  : new Date(selectedOrder.slaCutoff).toLocaleString()}
              </div>
              {selectedOrder.note && (
                <div style={{ color: '#dc2626' }}><strong>Note:</strong> {selectedOrder.note}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedDispatch && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedDispatch(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: 16
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 480 }}
          >
            <div className="card-header">
              <div>
                <h3 className="card-title">Dispatch Details: {selectedDispatch.id}</h3>
                <p className="card-sub">Order {selectedDispatch.orderId}</p>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setSelectedDispatch(null)}>
                Close
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
              <div><strong>Dispatch ID:</strong> {selectedDispatch.id}</div>
              <div><strong>Order ID:</strong> {selectedDispatch.orderId}</div>
              <div><strong>Customer:</strong> {selectedDispatch.customer || 'Unknown'}</div>
              <div><strong>Carrier:</strong> {selectedDispatch.carrier}</div>
              <div><strong>Tracking No:</strong> <code>{selectedDispatch.trackingNo}</code></div>
              <div><strong>Dock Door / Destination:</strong> {selectedDispatch.dockDoor}</div>
              <div><strong>Status:</strong> <StatusBadge status={selectedDispatch.status} /></div>
              <div>
                <strong>Scheduled / Created Date:</strong>{' '}
                {selectedDispatch.scheduledAt
                  ? new Date(selectedDispatch.scheduledAt).toLocaleString()
                  : 'N/A'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
