# Outbound / Fulfillment Operations Dashboard — Runbook (Member 4)

## Ownership Boundaries
- **Backend:** `backend/src/modules/outbound/`
- **Frontend:** `frontend/src/modules/outbound/`
- **Docs:** `docs/plans/outbound-runbook.md`

## API Endpoints
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/outbound/summary` | Stage counts, pipeline value, SLA-at-risk & active dispatches |
| GET | `/api/outbound/orders?status=&priority=&search=` | Filtered sales orders with SKU join |
| POST | `/api/outbound/orders` | Reserves stock or flags short-stock `exception` |
| PATCH | `/api/outbound/orders/:id/status` | Advances order stage; deducts stock & creates dispatch on ship |
| GET | `/api/outbound/dispatches` | Carrier dispatch queue with tracking numbers |
| PATCH | `/api/outbound/dispatches/:id/status` | Moves dispatch `staged` → `in_transit` → `delivered` |

## Verification Commands
```powershell
cd D:\smart-warehouse-inventory-management\backend
node --test src/modules/outbound/*.test.js src/modules/outbound/__tests__/*.test.js

cd D:\smart-warehouse-inventory-management\frontend
npm.cmd run build
```
