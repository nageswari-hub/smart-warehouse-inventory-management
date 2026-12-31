import React from 'react';

const DOORS = ['DOCK-1', 'DOCK-2', 'DOCK-3', 'DOCK-4'];

export default function DockStrip({ pos = [] }) {
  return (
    <div className="inbound-dock-strip">
      {DOORS.map((door) => {
        const activeCount = pos.filter((p) => p.dockDoor === door && p.status !== 'completed').length;
        return (
          <span key={door} className="inbound-dock-pill">
            {door}: {activeCount} active
          </span>
        );
      })}
    </div>
  );
}
