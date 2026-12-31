import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { executiveApi } from './api.js';
import KpiRibbon from './components/KpiRibbon.jsx';
import ThroughputChart from './components/ThroughputChart.jsx';
import SlaTrendChart from './components/SlaTrendChart.jsx';
import ZoneTable from './components/ZoneTable.jsx';
import ActivityFeed from './components/ActivityFeed.jsx';

export default function ExecutiveDashboard() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [zones, setZones] = useState([]);
  const [activity, setActivity] = useState([]);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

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

  const loadData = async (rangeDays = days) => {
    try {
      setLoading(true);
      setError('');
      const [s, t, z, a] = await Promise.all([
        executiveApi.getSummary(),
        executiveApi.getTrends(rangeDays),
        executiveApi.getZones(),
        executiveApi.getActivity(10)
      ]);
      setSummary(s.kpis);
      setTrends(t);
      setZones(z);
      setActivity(a);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(days);
  }, [days]);

  if (error) {
    return (
      <div className="error-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Failed to load executive metrics: {error}</span>
        <button className="btn btn-sm" onClick={() => loadData(days)}>Retry</button>
      </div>
    );
  }
  if (loading || !summary) return <div className="empty-state">Loading executive overview...</div>;

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {[7, 14].map((d) => (
            <button
              key={d}
              className={`btn btn-sm ${days === d ? 'btn-primary' : ''}`}
              onClick={() => setDays(d)}
            >
              Last {d} Days
            </button>
          ))}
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
