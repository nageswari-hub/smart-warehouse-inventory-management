import React, { useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { executiveApi } from './api.js';
import { useExecutiveData } from './hooks/useExecutiveData.js';
import KpiRibbon from './components/KpiRibbon.jsx';
import ThroughputChart from './components/ThroughputChart.jsx';
import SlaTrendChart from './components/SlaTrendChart.jsx';
import ZoneTable from './components/ZoneTable.jsx';
import ActivityFeed from './components/ActivityFeed.jsx';
import './styles.css';

export default function ExecutiveDashboard() {
  const [days, setDays] = useState(14);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { summary, trends, zones, activity, loading, error, setError, lastUpdated, reload } =
    useExecutiveData(days, autoRefresh, 30000);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await fetch(executiveApi.exportUrl);
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'executive-warehouse-summary.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  if (error) {
    return (
      <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Failed to load executive metrics: {error}</span>
        <button className="btn btn-sm" onClick={() => reload(days)}>Retry</button>
      </div>
    );
  }

  if (loading && !summary) {
    return <div className="empty-state">Loading executive overview...</div>;
  }

  if (!summary) {
    return (
      <div className="card empty-state">
        <p>No executive KPI data is available yet.</p>
        <button className="btn btn-primary btn-sm" onClick={() => reload(days)}>Reload Data</button>
      </div>
    );
  }

  return (
    <div className="exec-dashboard">
      <div className="exec-toolbar">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {[7, 14].map((d) => (
            <button
              key={d}
              className={`btn btn-sm ${days === d ? 'btn-primary' : ''}`}
              onClick={() => setDays(d)}
            >
              Last {d} Days
            </button>
          ))}
          <button
            className={`btn btn-sm ${autoRefresh ? 'btn-primary' : ''}`}
            onClick={() => setAutoRefresh((v) => !v)}
          >
            <RefreshCw size={13} /> Auto-Refresh: {autoRefresh ? 'ON' : 'OFF'}
          </button>
          {lastUpdated && (
            <span className="exec-meta-pill">
              Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleExportCsv} disabled={exporting}>
          <Download size={14} /> {exporting ? 'Exporting...' : 'Export CSV Summary'}
        </button>
      </div>

      <KpiRibbon summary={summary} zoneCount={zones.length} />

      <div className="grid-2">
        <ThroughputChart trends={trends} days={days} />
        <SlaTrendChart trends={trends} />
      </div>

      <div className="grid-2">
        <ZoneTable zones={zones} />
        <ActivityFeed activity={activity} />
      </div>
    </div>
  );
}
