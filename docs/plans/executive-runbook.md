# Executive Overview Dashboard — Runbook & Sign-Off (Member 1)

## Ownership Boundaries
- **Backend:** `backend/src/modules/executive/`
- **Frontend:** `frontend/src/modules/executive/`
- **Docs:** `docs/plans/executive-runbook.md`

## API Endpoints
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/executive/summary` | Aggregated KPIs (value, units, utilization, fill rate, OTS, alerts) |
| GET | `/api/executive/trends?days=7\|14` | Validated integer `days` (1–30, default 14) |
| GET | `/api/executive/zones?sortBy=utilization` | Zone capacity, stock value, temp/humidity & `tempWarning` |
| GET | `/api/executive/activity?limit=N&module=` | Cross-module audit feed (capped 1–50) |
| GET | `/api/executive/export` | RFC-4180 CSV summary attachment |

## KPI Formulas (`analytics.js`)
- **Utilization %:** `(used / capacity) * 100` (1 decimal, `0` when capacity is `0`)
- **Inventory Value ($):** `sum(onHand * unitCost)` rounded to nearest integer
- **Delta:** `current - previous` (1 decimal)

## Verification Commands
```powershell
cd D:\smart-warehouse-inventory-management\backend
node --test src/modules/executive/__tests__/*.test.js

cd D:\smart-warehouse-inventory-management\frontend
npm.cmd run build
```

## Demo Checklist
- [x] 5 KPI cards render live warehouse totals & deltas
- [x] 7-day / 14-day toggle updates both AreaChart and LineChart
- [x] Zone table sorts by utilization and highlights high capacity / temp warnings
- [x] Activity feed filters by module (`all`, `executive`, `inventory`, `inbound`, `outbound`)
- [x] Auto-refresh (30s) toggle cleans up timer cleanly on unmount
- [x] CSV export downloads `executive-warehouse-summary.csv`
- [x] All 30 PRs touch only Member 1 exclusive paths (zero merge conflicts)
