# Inbound / Receiving Operations Dashboard — Runbook & SOP (Member 3)

## Ownership Boundaries
- **Backend:** `backend/src/modules/inbound/`
- **Frontend:** `frontend/src/modules/inbound/`
- **Docs:** `docs/plans/inbound-runbook.md`

## API Endpoints
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/inbound/summary` | Open POs, arriving count, QC pending, received units, avg dock-to-stock |
| GET | `/api/inbound/purchase-orders?status=&search=` | Enriched PO list with `skuName` and `completionPct` |
| POST | `/api/inbound/purchase-orders` | Create scheduled purchase order |
| PATCH | `/api/inbound/purchase-orders/:id/status` | Transition PO status and QC result |
| POST | `/api/inbound/purchase-orders/:id/receive` | Receive units into inventory & auto-create put-away task |
| GET | `/api/inbound/putaway-tasks` | List dock-to-bin put-away tasks |
| PATCH | `/api/inbound/putaway-tasks/:id` | Move put-away task `pending` → `in_progress` → `completed` |

## PO Lifecycle State Machine
`scheduled` → `arrived` → `receiving` → `qc_pending` → `completed`

## Verification Commands
```powershell
cd D:\smart-warehouse-inventory-management\backend
node --test src/modules/inbound/*.test.js src/modules/inbound/__tests__/*.test.js

cd D:\smart-warehouse-inventory-management\frontend
npm.cmd run build
```

## Demo Checklist
- [ ] KPI cards show open POs, pending QC, units received & avg dock-to-stock
- [ ] Purchase Orders table filters by status and search query
- [ ] New PO form creates scheduled PO and updates list
- [ ] Receive Batch adds stock and queues a put-away task
- [ ] Put-Away Task Queue transitions `pending` → `in_progress` → `completed`
- [ ] PO Stage Distribution chart reflects live counts
