# Inventory & Stock Alerts Dashboard — Runbook (Member 2)

## Ownership Boundaries
- **Backend:** `backend/src/modules/inventory/`
- **Frontend:** `frontend/src/modules/inventory/`
- **Docs:** `docs/plans/inventory-runbook.md`

## API Endpoints
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/inventory/skus?search=&zoneId=&abcClass=&status=` | Filtered SKU list with computed availability & DOS |
| POST | `/api/inventory/skus` | Create SKU with validation and audit log |
| PATCH | `/api/inventory/skus/:id/adjust` | Adjust stock by non-zero delta (clamped >= 0) |
| GET | `/api/inventory/alerts` | Severity-sorted low/critical, dead-stock & expiry alerts |
| GET | `/api/inventory/batches` | Tracked lots joined with SKU name & expiry status |
| GET | `/api/inventory/abc-summary` | SKU count, units & stock value grouped by A/B/C |

## Verification Commands
```powershell
cd D:\smart-warehouse-inventory-management\backend
node --test src/modules/inventory/__tests__/*.test.js

cd D:\smart-warehouse-inventory-management\frontend
npm.cmd run build
```
