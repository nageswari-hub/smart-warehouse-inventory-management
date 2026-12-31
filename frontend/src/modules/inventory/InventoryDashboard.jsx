import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Boxes, AlertCircle, PackageMinus, Plus, Minus, Layers } from 'lucide-react';
import { KpiCard, StatusBadge } from '../../components/ui/UiPrimitives.jsx';
import { inventoryApi } from './api.js';

const EMPTY_SKU = {
  name: '',
  category: 'Packaging',
  zoneId: 'Z-C',
  bin: 'C-06-01',
  onHand: 100,
  reorderPoint: 30,
  unitCost: 25,
  abcClass: 'B'
};

export default function InventoryDashboard() {
  const [skus, setSkus] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [abc, setAbc] = useState([]);
  const [search, setSearch] = useState('');
  const [abcFilter, setAbcFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_SKU);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setError('');
      const [s, a, b, c] = await Promise.all([
        inventoryApi.getSkus({ search, abcClass: abcFilter, status: statusFilter }),
        inventoryApi.getAlerts(),
        inventoryApi.getBatches(),
        inventoryApi.getAbcSummary()
      ]);
      setSkus(s);
      setAlerts(a);
      setBatches(b);
      setAbc(c);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, abcFilter, statusFilter]);

  const handleAdjust = async (skuId, delta) => {
    try {
      await inventoryApi.adjustStock(skuId, delta, delta > 0 ? 'Quick restock' : 'Cycle count deduction');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateSku = async (e) => {
    e.preventDefault();
    try {
      await inventoryApi.createSku(form);
      setForm(EMPTY_SKU);
      setShowAdd(false);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const lowCount = alerts.filter((a) => a.type === 'low_stock').length;
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const totalUnits = skus.reduce((s, x) => s + x.onHand, 0);

  return (
    <div>
      {error && <div className="error-banner">{error}</div>}

      <div className="kpi-grid">
        <KpiCard title="Visible SKUs" value={skus.length} subtitle="Active catalog items" icon={Boxes} iconBg="#eff6ff" iconColor="#2563eb" />
        <KpiCard title="Total On-Hand Units" value={totalUnits.toLocaleString()} subtitle="Filtered stock sum" icon={Layers} iconBg="#ecfdf5" iconColor="#059669" />
        <KpiCard title="Low / Critical Stock Alerts" value={lowCount} subtitle={`${criticalCount} critical overall`} icon={AlertCircle} iconBg="#fef2f2" iconColor="#dc2626" />
        <KpiCard title="Tracked Batches / Lots" value={batches.length} subtitle={`${batches.filter((b) => b.status !== 'active').length} require attention`} icon={PackageMinus} iconBg="#fffbeb" iconColor="#d97706" />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Real-Time SKU Inventory</h3>
            <p className="card-sub">Search, filter by ABC class or health status, and adjust stock inline</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus size={14} /> {showAdd ? 'Cancel' : 'Add SKU'}
          </button>
        </div>

        {showAdd && (
          <form className="form-grid" onSubmit={handleCreateSku}>
            <input className="input" placeholder="SKU Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Category *" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <select className="select" value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
              <option value="Z-A">Zone A (Electronics)</option>
              <option value="Z-B">Zone B (Cold Chain)</option>
              <option value="Z-C">Zone C (Fast-Moving)</option>
              <option value="Z-D">Zone D (Bulk)</option>
              <option value="Z-E">Zone E (Returns)</option>
            </select>
            <input className="input" placeholder="Bin (e.g. C-06-01)" value={form.bin} onChange={(e) => setForm({ ...form, bin: e.target.value })} />
            <input className="input" type="number" placeholder="On Hand" value={form.onHand} onChange={(e) => setForm({ ...form, onHand: Number(e.target.value) })} />
            <input className="input" type="number" placeholder="Reorder Point" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: Number(e.target.value) })} />
            <input className="input" type="number" placeholder="Unit Cost ($)" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: Number(e.target.value) })} />
            <select className="select" value={form.abcClass} onChange={(e) => setForm({ ...form, abcClass: e.target.value })}>
              <option value="A">Class A</option>
              <option value="B">Class B</option>
              <option value="C">Class C</option>
            </select>
            <button type="submit" className="btn btn-primary">Save SKU</button>
          </form>
        )}

        <div className="toolbar">
          <input className="input" placeholder="Search SKU, name, category, bin..." style={{ minWidth: 240 }} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="select" value={abcFilter} onChange={(e) => setAbcFilter(e.target.value)}>
            <option value="">All ABC Classes</option>
            <option value="A">Class A (High Value)</option>
            <option value="B">Class B (Medium)</option>
            <option value="C">Class C (Low)</option>
          </select>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Stock Statuses</option>
            <option value="critical">Critical</option>
            <option value="low">Low Stock</option>
            <option value="healthy">Healthy</option>
            <option value="dead">Dead Stock (60d+)</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Zone / Bin</th>
                <th>Class</th>
                <th>On Hand</th>
                <th>Available</th>
                <th>Reorder Pt</th>
                <th>Days Supply</th>
                <th>Status</th>
                <th>Quick Adjust</th>
              </tr>
            </thead>
            <tbody>
              {skus.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.id}</strong></td>
                  <td>
                    <div style={{ fontWeight: 500, color: '#0f172a' }}>{s.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{s.category} • ${s.unitCost}/unit</div>
                  </td>
                  <td>{s.zoneId} / <code>{s.bin}</code></td>
                  <td><span className="badge badge-info">{s.abcClass}</span></td>
                  <td><strong>{s.onHand}</strong></td>
                  <td>{s.available}</td>
                  <td>{s.reorderPoint}</td>
                  <td>{s.daysOfSupply === 999 ? '—' : `${s.daysOfSupply}d`}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button className="btn btn-sm" title="Remove 10" onClick={() => handleAdjust(s.id, -10)}><Minus size={12} />10</button>
                      <button className="btn btn-sm" title="Add 25" onClick={() => handleAdjust(s.id, 25)}><Plus size={12} />25</button>
                    </div>
                  </td>
                </tr>
              ))}
              {skus.length === 0 && (
                <tr><td colSpan={10} className="empty-state">No SKUs match the current filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Reorder, Dead Stock &amp; Expiry Alerts</h3>
              <p className="card-sub">Sorted by severity across SKUs and batch lots</p>
            </div>
          </div>
          <div className="alert-list">
            {alerts.map((a) => (
              <div key={a.id} className={`alert-item ${a.severity}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div className="alert-title">{a.title}</div>
                  <StatusBadge status={a.severity} />
                </div>
                <div className="alert-msg">{a.message}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">ABC Inventory Value Breakdown</h3>
                <p className="card-sub">Stock value ($) by classification tier</p>
              </div>
            </div>
            <div style={{ width: '100%', height: 210 }}>
              <ResponsiveContainer>
                <BarChart data={abc}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="abcClass" fontSize={12} stroke="#64748b" />
                  <YAxis fontSize={12} stroke="#64748b" />
                  <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                  <Bar dataKey="totalValue" name="Stock Value ($)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Batch / Lot Expiry Tracker</h3>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Lot</th><th>SKU</th><th>Qty</th><th>Expiry</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td><strong>{b.id}</strong></td>
                      <td>{b.skuId}</td>
                      <td>{b.quantity}</td>
                      <td>{b.expiryDate}</td>
                      <td><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
