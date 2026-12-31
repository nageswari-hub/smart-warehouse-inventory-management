import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Boxes,
  PackageCheck,
  Truck,
  Warehouse,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import { api } from './api/client.js';

// Fixed module registry (FROZEN after bootstrap to guarantee zero merge conflicts)
import ExecutiveDashboard from './modules/executive/ExecutiveDashboard.jsx';
import InventoryDashboard from './modules/inventory/InventoryDashboard.jsx';
import InboundDashboard from './modules/inbound/InboundDashboard.jsx';
import OutboundDashboard from './modules/outbound/OutboundDashboard.jsx';

const DASHBOARDS = [
  {
    id: 'executive',
    label: 'Executive Overview',
    owner: 'M1',
    description: 'High-level KPIs, warehouse capacity, throughput trends, and cross-zone visibility',
    icon: LayoutDashboard,
    Component: ExecutiveDashboard
  },
  {
    id: 'inventory',
    label: 'Inventory & Alerts',
    owner: 'M2',
    description: 'Real-time SKU stock levels, ABC classification, batch expiry, and reorder alerts',
    icon: Boxes,
    Component: InventoryDashboard
  },
  {
    id: 'inbound',
    label: 'Inbound / Receiving',
    owner: 'M3',
    description: 'Purchase orders, dock receiving, QC workflow, and put-away task execution',
    icon: PackageCheck,
    Component: InboundDashboard
  },
  {
    id: 'outbound',
    label: 'Outbound / Fulfillment',
    owner: 'M4',
    description: 'Sales order pipeline, pick/pack/ship workflow, SLA cutoffs, and carrier dispatches',
    icon: Truck,
    Component: OutboundDashboard
  }
];

export default function App() {
  const [activeId, setActiveId] = useState('executive');
  const [apiOnline, setApiOnline] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const checkHealth = async () => {
    try {
      await api.get('/health');
      setApiOnline(true);
    } catch {
      setApiOnline(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, [refreshKey]);

  const handleReset = async () => {
    if (!window.confirm('Reset demo warehouse data back to initial seeded values?')) return;
    await api.post('/admin/reset', {});
    setRefreshKey((k) => k + 1);
  };

  const current = DASHBOARDS.find((d) => d.id === activeId) || DASHBOARDS[0];
  const ActiveComponent = current.Component;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Warehouse size={21} />
          </div>
          <div>
            <div className="brand-title">SmartWMS</div>
            <div className="brand-sub">Warehouse &amp; Inventory Hub</div>
          </div>
        </div>

        <div className="nav-label">Dashboards (4 Modules)</div>
        <nav className="nav-list">
          {DASHBOARDS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${activeId === item.id ? 'active' : ''}`}
                onClick={() => setActiveId(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                <span className="nav-meta">{item.owner}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="api-status">
            <span className={`dot ${apiOnline ? '' : 'offline'}`} />
            <span>API {apiOnline ? 'Connected (Port 4000)' : 'Offline'}</span>
          </div>
          <button className="btn btn-dark btn-sm" onClick={handleReset}>
            <RotateCcw size={13} /> Reset Seed Data
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1>{current.label}</h1>
            <p>{current.description}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn" onClick={() => setRefreshKey((k) => k + 1)}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </header>

        <main className="content">
          <ActiveComponent key={`${current.id}-${refreshKey}`} onGlobalRefresh={() => setRefreshKey((k) => k + 1)} />
        </main>
      </div>
    </div>
  );
}
