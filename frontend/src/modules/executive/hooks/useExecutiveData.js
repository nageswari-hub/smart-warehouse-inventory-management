import { useCallback, useEffect, useState } from 'react';
import { executiveApi } from '../api.js';

export function useExecutiveData(days = 14, autoRefresh = false, intervalMs = 30000) {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [zones, setZones] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = useCallback(async (rangeDays = days) => {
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
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadData(days);
  }, [days, loadData]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const id = setInterval(() => loadData(days), intervalMs);
    return () => clearInterval(id);
  }, [autoRefresh, intervalMs, days, loadData]);

  return { summary, trends, zones, activity, loading, error, setError, lastUpdated, reload: loadData };
}
