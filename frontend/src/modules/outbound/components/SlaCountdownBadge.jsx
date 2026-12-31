import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
function formatRemaining(targetIso, nowMs) {
  const cutoffMs = Date.parse(targetIso);
  if (!Number.isFinite(cutoffMs)) return { label: 'â€”', tone: 'neutral' };
  const diffMin = Math.round((cutoffMs - nowMs) / 60000);
  if (diffMin <= 0) {
    return { label: `${Math.abs(diffMin)}m overdue`, tone: 'danger' };
  }
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  const label = hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
  if (diffMin <= 90) return { label, tone: 'danger' };
  if (diffMin <= 180) return { label, tone: 'warning' };
  return { label, tone: 'success' };
}
export default function SlaCountdownBadge({ slaCutoff, status }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (status === 'shipped') return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [status]);
  if (status === 'shipped') {
    return <span className="badge badge-success">Completed</span>;
  }
  const { label, tone } = formatRemaining(slaCutoff, nowMs);
  return (
    <span className={`badge badge-${tone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <Clock size={11} />
      {label}
    </span>
  );
}
