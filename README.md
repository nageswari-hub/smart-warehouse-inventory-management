# Smart Warehouse & Inventory Management (4-Dashboard Edition)

A modular full-stack **Smart Warehouse & Inventory Management** application designed specifically for a **4-member engineering team** with **zero merge conflicts**.

## Dashboards & Ownership

| Member | Dashboard | Backend Exclusive Path | Frontend Exclusive Path | PR Plan |
|---|---|---|---|---|
| **Member 1** | Executive Overview | `backend/src/modules/executive/` | `frontend/src/modules/executive/` | 30 PRs |
| **Member 2** | Inventory & Stock Alerts | `backend/src/modules/inventory/` | `frontend/src/modules/inventory/` | 30 PRs |
| **Member 3** | Inbound / Receiving | `backend/src/modules/inbound/` | `frontend/src/modules/inbound/` | 30 PRs |
| **Member 4** | Outbound / Fulfillment | `backend/src/modules/outbound/` | `frontend/src/modules/outbound/` | 30 PRs |

## Shared Core (Frozen After Bootstrap)

To prevent merge conflicts across all 120 PRs, the shared host files are locked after the initial bootstrap commit (`v0.1.0-bootstrap`):

- `backend/src/server.js` (fixed router mounts for all 4 modules)
- `backend/src/db/store.js` & `seedData.js` (shared JSON-persisted store)
- `backend/src/middleware/` (`logger.js`, `errorHandler.js`)
- `frontend/src/App.jsx`, `main.jsx`, `index.css` (fixed sidebar registry & theme)
- `frontend/src/api/client.js` & `frontend/src/components/ui/`

## Quick Start

### 1. Backend API (Port 4000)
```powershell
cd D:\smart-warehouse-inventory-management\backend
npm.cmd install
npm.cmd start
```

### 2. Frontend UI (Port 5173)
```powershell
cd D:\smart-warehouse-inventory-management\frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

## Individual 30-PR Plan PDFs

Generated inside `docs/pdfs/`:
- `Member1_Executive_Overview_30_PR_Plan.pdf`
- `Member2_Inventory_Stock_Alerts_30_PR_Plan.pdf`
- `Member3_Inbound_Receiving_30_PR_Plan.pdf`
- `Member4_Outbound_Fulfillment_30_PR_Plan.pdf`
- `Master_Team_Architecture_Zero_Conflict_Plan.pdf`
