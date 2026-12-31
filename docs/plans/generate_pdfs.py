import os
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    HRFlowable,
)

OUT_DIR = r"D:\smart-warehouse-inventory-management\docs\pdfs"
os.makedirs(OUT_DIR, exist_ok=True)


def build_member_prs(prefix, mod, items):
    """items: list of (pr_num, phase, layer, slug, title, files, dep, ac)"""
    return [
        {
            "id": f"{prefix}-PR{n:02d}",
            "num": n,
            "phase": phase,
            "layer": layer,
            "branch": f"feat/{mod}/pr{n:02d}-{slug}",
            "title": title,
            "files": files,
            "dep": dep,
            "ac": ac,
        }
        for (n, phase, layer, slug, title, files, dep, ac) in items
    ]


MEMBERS = [
    {
        "filename": "Member1_Executive_Overview_30_PR_Plan.pdf",
        "member": "Member 1",
        "prefix": "M1",
        "module": "executive",
        "dashboard": "Executive Overview Dashboard",
        "tagline": "Cross-warehouse KPIs, utilization analytics, service-level trends, activity feed & CSV exports",
        "accent": colors.HexColor("#1d4ed8"),
        "accent_light": colors.HexColor("#eff6ff"),
        "backend_dir": "backend/src/modules/executive/",
        "frontend_dir": "frontend/src/modules/executive/",
        "endpoints": [
            ("GET", "/api/executive/summary", "Aggregated warehouse KPIs (value, fill rate, OTS, utilization, alerts)"),
            ("GET", "/api/executive/trends?days=7|14", "Daily time-series throughput & SLA trend metrics"),
            ("GET", "/api/executive/zones", "Zone-level capacity, SKU count, stock value, temp/humidity"),
            ("GET", "/api/executive/activity?limit=N", "Cross-module operational audit log feed"),
            ("GET", "/api/executive/export", "Downloadable executive KPI summary CSV report"),
        ],
        "features_be": [
            "KPI rollup aggregation service reading skus, zones, POs & orders",
            "Configurable 7-day / 14-day / 30-day trend windowing",
            "Zone utilization, stock value & IoT temp/humidity merger",
            "Audit activity feed pagination & module filtering",
            "RFC-4180 CSV export generator with audit logging",
            "Service-layer validation, caching & unit test suite",
        ],
        "features_fe": [
            "5-card Executive KPI ribbon with period deltas",
            "Inbound vs. Outbound unit throughput AreaChart (Recharts)",
            "Fill Rate & On-Time Shipping SLA LineChart",
            "Zone Capacity & Environment progress table",
            "Live cross-module Activity Feed with module badges",
            "Time-range toggle, CSV download & responsive print view",
        ],
        "prs": build_member_prs("M1", "executive", [
            (1, "Phase 1: Backend", "BE", "module-scaffold", "Scaffold executive module files & router skeleton", "modules/executive/{routes,service,controller}.js", "Bootstrap", "Module mounts cleanly at /api/executive"),
            (2, "Phase 1: Backend", "BE", "kpi-formula-util", "Add KPI aggregation math helper utilities", "modules/executive/analytics.js", "PR01", "Pure functions compute utilization, value & deltas"),
            (3, "Phase 1: Backend", "BE", "summary-service", "Implement executive summary rollup service", "modules/executive/service.js", "PR02", "Returns accurate KPI totals from seeded store"),
            (4, "Phase 1: Backend", "BE", "summary-endpoint", "Expose GET /api/executive/summary endpoint", "modules/executive/routes.js", "PR03", "HTTP 200 with structured kpis JSON payload"),
            (5, "Phase 1: Backend", "BE", "trends-service", "Implement KPI trend windowing service (7/14/30d)", "modules/executive/service.js", "PR02", "Slices kpiHistory safely for valid ranges"),
            (6, "Phase 1: Backend", "BE", "trends-endpoint", "Expose GET /api/executive/trends with query validation", "modules/executive/{routes,validators}.js", "PR05", "Rejects negative days; defaults to 14 days"),
            (7, "Phase 1: Backend", "BE", "zone-metrics", "Implement zone capacity & telemetry aggregation", "modules/executive/service.js", "PR02", "Joins SKU counts & value per zone ID"),
            (8, "Phase 1: Backend", "BE", "zones-endpoint", "Expose GET /api/executive/zones endpoint", "modules/executive/routes.js", "PR07", "Returns utilizationPct, tempC, humidity, manager"),
            (9, "Phase 1: Backend", "BE", "activity-service", "Implement audit activity feed query & module filter", "modules/executive/service.js", "PR01", "Supports limit & optional module filter"),
            (10, "Phase 1: Backend", "BE", "activity-endpoint", "Expose GET /api/executive/activity endpoint", "modules/executive/routes.js", "PR09", "Returns newest-first capped audit entries"),
            (11, "Phase 1: Backend", "BE", "csv-builder", "Build RFC-4180 CSV report formatter", "modules/executive/export.js", "PR03", "Escapes commas/quotes cleanly in KPI rows"),
            (12, "Phase 1: Backend", "BE", "export-endpoint", "Expose GET /api/executive/export download route", "modules/executive/routes.js", "PR11", "Sends text/csv attachment header & logs audit"),
            (13, "Phase 1: Backend", "BE", "error-handling", "Add defensive error handling & controller layer", "modules/executive/controller.js", "PR04-12", "Structured 400/500 responses on bad params"),
            (14, "Phase 1: Backend", "BE", "be-unit-tests", "Add backend unit tests for KPI math & CSV export", "modules/executive/__tests__/analytics.test.js", "PR13", "All unit tests pass via node --test"),
            (15, "Phase 2: Frontend", "FE", "api-client", "Create isolated executive API client module", "frontend/.../executive/api.js", "PR04,06,08", "Exports getSummary, getTrends, getZones, getActivity"),
            (16, "Phase 2: Frontend", "FE", "dashboard-shell", "Build ExecutiveDashboard container & loading state", "frontend/.../executive/ExecutiveDashboard.jsx", "PR15", "Fetches parallel endpoints; handles error banner"),
            (17, "Phase 2: Frontend", "FE", "kpi-ribbon", "Create 5-card Executive KPI ribbon component", "frontend/.../executive/components/KpiRibbon.jsx", "PR16", "Displays inventory $, fill rate, OTS, util, alerts"),
            (18, "Phase 2: Frontend", "FE", "throughput-chart", "Add Inbound vs Outbound AreaChart (Recharts)", "frontend/.../executive/components/ThroughputChart.jsx", "PR16", "Responsive chart with hover tooltips & legend"),
            (19, "Phase 2: Frontend", "FE", "sla-line-chart", "Add Fill Rate & On-Time Shipping LineChart", "frontend/.../executive/components/SlaTrendChart.jsx", "PR16", "Y-axis scaled 90–100% with clear series styling"),
            (20, "Phase 2: Frontend", "FE", "zone-table", "Build Zone Capacity & Environment table", "frontend/.../executive/components/ZoneTable.jsx", "PR16", "Progress bars color-coded by utilization %"),
            (21, "Phase 2: Frontend", "FE", "activity-feed", "Build Cross-Module Activity Feed panel", "frontend/.../executive/components/ActivityFeed.jsx", "PR16", "Shows module badge, timestamp & detail message"),
            (22, "Phase 3: Features", "FE", "date-range-toggle", "Add 7-day / 14-day interactive range switcher", "frontend/.../executive/ExecutiveDashboard.jsx", "PR18,19", "Re-fetches trend API and updates both charts"),
            (23, "Phase 3: Features", "FE", "csv-export-btn", "Wire Export CSV button to /api/executive/export", "frontend/.../executive/ExecutiveDashboard.jsx", "PR12,16", "Triggers instant file download in browser"),
            (24, "Phase 3: Features", "FE", "zone-sort-filter", "Add zone sorting by utilization & temp warning highlight", "frontend/.../executive/components/ZoneTable.jsx", "PR20", "Highlights zones >85% utilization or temp drift"),
            (25, "Phase 3: Features", "FE", "activity-filter", "Add module filter chips to Activity Feed", "frontend/.../executive/components/ActivityFeed.jsx", "PR21", "Filters feed by executive/inventory/inbound/outbound"),
            (26, "Phase 3: Features", "FE", "auto-refresh-hook", "Add optional 30s auto-refresh hook & status pill", "frontend/.../executive/hooks/useExecutiveData.js", "PR16", "Cleans up interval on unmount; zero memory leaks"),
            (27, "Phase 3: Features", "FE", "responsive-styles", "Add executive module responsive & print stylesheet", "frontend/.../executive/styles.css", "PR17-21", "Clean layout on desktop, tablet & print PDF"),
            (28, "Phase 4: QA", "QA", "fe-empty-error", "Harden empty states, retry buttons & error boundaries", "frontend/.../executive/ExecutiveDashboard.jsx", "PR27", "Graceful UI when API returns empty or 500"),
            (29, "Phase 4: QA", "QA", "integration-test", "Add API integration smoke script for executive routes", "modules/executive/__tests__/integration.test.js", "PR14", "Verifies all 5 endpoints return valid contracts"),
            (30, "Phase 4: QA", "QA", "module-docs", "Write executive dashboard runbook & PR sign-off doc", "docs/plans/executive-runbook.md", "PR29", "Documents KPIs, formulas, APIs & demo checklist"),
        ]),
    },
    {
        "filename": "Member2_Inventory_Stock_Alerts_30_PR_Plan.pdf",
        "member": "Member 2",
        "prefix": "M2",
        "module": "inventory",
        "dashboard": "Real-Time Inventory & Stock Alerts Dashboard",
        "tagline": "SKU catalog, live stock adjustments, ABC classification, batch/lot expiry & reorder alerts",
        "accent": colors.HexColor("#047857"),
        "accent_light": colors.HexColor("#ecfdf5"),
        "backend_dir": "backend/src/modules/inventory/",
        "frontend_dir": "frontend/src/modules/inventory/",
        "endpoints": [
            ("GET", "/api/inventory/skus?search=&zoneId=&abcClass=&status=", "Filtered SKU catalog with computed available & days-of-supply"),
            ("POST", "/api/inventory/skus", "Create a new SKU record with validation & audit log"),
            ("PATCH", "/api/inventory/skus/:id/adjust", "Adjust stock on hand by delta with reason tracking"),
            ("GET", "/api/inventory/alerts", "Severity-sorted low-stock, dead-stock & batch expiry alerts"),
            ("GET", "/api/inventory/batches", "Batch/lot records joined with SKU names & expiry status"),
            ("GET", "/api/inventory/abc-summary", "SKU count, unit sum & stock value grouped by ABC tier"),
        ],
        "features_be": [
            "SKU enrichment engine (available, daysOfSupply, status, stockValue)",
            "Multi-parameter search & filter query pipeline",
            "Validated SKU creation & safe non-negative stock adjustment",
            "Severity-ranked reorder, critical, dead-stock & expiry alerts",
            "Batch/lot tracking with SKU join & quarantine visibility",
            "ABC classification valuation rollup endpoint",
        ],
        "features_fe": [
            "4-card Inventory KPI summary (SKUs, units, alerts, lots)",
            "Real-time SKU table with inline +25 / -10 adjust controls",
            "Multi-filter toolbar (search, ABC class, health status)",
            "Collapsible Add SKU form with immediate table refresh",
            "Color-coded Alerts Feed (critical / warning / info)",
            "ABC Value BarChart (Recharts) & Batch Expiry tracker table",
        ],
        "prs": build_member_prs("M2", "inventory", [
            (1, "Phase 1: Backend", "BE", "module-scaffold", "Scaffold inventory module files & router skeleton", "modules/inventory/{routes,service,controller}.js", "Bootstrap", "Module mounts cleanly at /api/inventory"),
            (2, "Phase 1: Backend", "BE", "sku-enrichment", "Implement SKU enrichment helper (available, DOS, status)", "modules/inventory/enrichment.js", "PR01", "Computes critical/low/healthy/dead accurately"),
            (3, "Phase 1: Backend", "BE", "list-skus-service", "Implement filtered SKU listing service", "modules/inventory/service.js", "PR02", "Filters by search, zoneId, abcClass & status"),
            (4, "Phase 1: Backend", "BE", "list-skus-route", "Expose GET /api/inventory/skus endpoint", "modules/inventory/routes.js", "PR03", "HTTP 200 with enriched SKU array"),
            (5, "Phase 1: Backend", "BE", "sku-validators", "Add SKU payload & adjustment delta validators", "modules/inventory/validators.js", "PR01", "Rejects missing name/category or zero delta"),
            (6, "Phase 1: Backend", "BE", "create-sku", "Implement POST /api/inventory/skus with audit log", "modules/inventory/{service,routes}.js", "PR05", "Creates SKU (201) & records SKU_CREATED audit"),
            (7, "Phase 1: Backend", "BE", "adjust-stock", "Implement PATCH /api/inventory/skus/:id/adjust", "modules/inventory/{service,routes}.js", "PR05", "Clamps onHand >= 0 & logs STOCK_ADJUSTED"),
            (8, "Phase 1: Backend", "BE", "low-stock-alerts", "Build low-stock & critical-stock alert generator", "modules/inventory/alerts.js", "PR02", "Calculates suggested reorder quantity"),
            (9, "Phase 1: Backend", "BE", "dead-batch-alerts", "Add dead-stock (60d+) & batch expiry alerts", "modules/inventory/alerts.js", "PR08", "Flags expiring_soon & quarantined lots"),
            (10, "Phase 1: Backend", "BE", "alerts-route", "Expose GET /api/inventory/alerts endpoint", "modules/inventory/routes.js", "PR09", "Returns alerts sorted critical -> warning -> info"),
            (11, "Phase 1: Backend", "BE", "batches-endpoint", "Implement GET /api/inventory/batches with SKU join", "modules/inventory/{service,routes}.js", "PR01", "Includes skuName, quantity, expiryDate, status"),
            (12, "Phase 1: Backend", "BE", "abc-endpoint", "Implement GET /api/inventory/abc-summary rollup", "modules/inventory/{service,routes}.js", "PR03", "Groups SKU count, units & $ value by A/B/C"),
            (13, "Phase 1: Backend", "BE", "controller-errors", "Refactor routes through controller & 404/400 guards", "modules/inventory/controller.js", "PR04-12", "Consistent error codes across endpoints"),
            (14, "Phase 1: Backend", "BE", "be-unit-tests", "Add unit tests for enrichment & alert severity rules", "modules/inventory/__tests__/alerts.test.js", "PR13", "All edge cases pass via node --test"),
            (15, "Phase 2: Frontend", "FE", "api-client", "Create isolated inventory API client wrapper", "frontend/.../inventory/api.js", "PR04-12", "Exports getSkus, createSku, adjustStock, etc."),
            (16, "Phase 2: Frontend", "FE", "dashboard-shell", "Build InventoryDashboard container & data loader", "frontend/.../inventory/InventoryDashboard.jsx", "PR15", "Parallel fetches for SKUs, alerts, batches, ABC"),
            (17, "Phase 2: Frontend", "FE", "kpi-cards", "Create Inventory KPI summary cards component", "frontend/.../inventory/components/InventoryKpis.jsx", "PR16", "Displays visible SKUs, units, alerts & batches"),
            (18, "Phase 2: Frontend", "FE", "sku-table", "Build Real-Time SKU inventory table component", "frontend/.../inventory/components/SkuTable.jsx", "PR16", "Shows zone/bin, ABC badge, DOS & status badge"),
            (19, "Phase 2: Frontend", "FE", "filter-toolbar", "Add search, ABC class & stock status filter bar", "frontend/.../inventory/components/SkuFilters.jsx", "PR18", "Debounced filtering re-queries API smoothly"),
            (20, "Phase 2: Frontend", "FE", "alerts-panel", "Build severity-coded Reorder & Expiry Alerts panel", "frontend/.../inventory/components/AlertsPanel.jsx", "PR16", "Left-border color coding for critical/warn/info"),
            (21, "Phase 2: Frontend", "FE", "abc-chart", "Add ABC Inventory Value BarChart (Recharts)", "frontend/.../inventory/components/AbcChart.jsx", "PR16", "Currency-formatted tooltip & clean axis labels"),
            (22, "Phase 2: Frontend", "FE", "batch-table", "Build Batch / Lot Expiry tracker table", "frontend/.../inventory/components/BatchTable.jsx", "PR16", "Highlights expiring_soon & quarantined lots"),
            (23, "Phase 3: Features", "FE", "add-sku-form", "Add collapsible Create SKU form with validation", "frontend/.../inventory/components/AddSkuForm.jsx", "PR06,18", "Persists new SKU & refreshes table/ABC chart"),
            (24, "Phase 3: Features", "FE", "inline-adjust", "Wire quick -10 / +25 inline stock adjustment buttons", "frontend/.../inventory/components/SkuTable.jsx", "PR07,18", "Updates stock & recalculates alerts instantly"),
            (25, "Phase 3: Features", "FE", "custom-adjust-modal", "Add custom delta & reason adjustment modal", "frontend/.../inventory/components/AdjustModal.jsx", "PR24", "Captures reason text for audit trail"),
            (26, "Phase 3: Features", "FE", "alert-type-filter", "Add alert filter pills (All / Low / Dead / Batch)", "frontend/.../inventory/components/AlertsPanel.jsx", "PR20", "Quickly isolates urgent reorder items"),
            (27, "Phase 3: Features", "FE", "responsive-styles", "Add inventory module responsive styles & badges", "frontend/.../inventory/styles.css", "PR17-22", "Table scrolls gracefully on smaller screens"),
            (28, "Phase 4: QA", "QA", "fe-error-handling", "Add inline validation feedback & empty filter states", "frontend/.../inventory/InventoryDashboard.jsx", "PR27", "Clear messaging when 0 SKUs match filter"),
            (29, "Phase 4: QA", "QA", "integration-test", "Add API integration tests for SKU CRUD & adjust", "modules/inventory/__tests__/integration.test.js", "PR14", "Verifies POST -> PATCH -> GET lifecycle"),
            (30, "Phase 4: QA", "QA", "module-docs", "Write inventory dashboard runbook & API guide", "docs/plans/inventory-runbook.md", "PR29", "Documents ABC logic, alerts & demo scenarios"),
        ]),
    },
    {
        "filename": "Member3_Inbound_Receiving_30_PR_Plan.pdf",
        "member": "Member 3",
        "prefix": "M3",
        "module": "inbound",
        "dashboard": "Inbound / Receiving Operations Dashboard",
        "tagline": "Purchase orders, dock scheduling, shipment receiving, quality check & put-away task execution",
        "accent": colors.HexColor("#0369a1"),
        "accent_light": colors.HexColor("#f0f9ff"),
        "backend_dir": "backend/src/modules/inbound/",
        "frontend_dir": "frontend/src/modules/inbound/",
        "endpoints": [
            ("GET", "/api/inbound/summary", "Open POs, arriving count, QC pending, received units & dock-to-stock"),
            ("GET", "/api/inbound/purchase-orders?status=&search=", "PO list enriched with skuName & completionPct"),
            ("POST", "/api/inbound/purchase-orders", "Create a new scheduled purchase order"),
            ("PATCH", "/api/inbound/purchase-orders/:id/status", "Advance PO lifecycle & QC pass/fail status"),
            ("POST", "/api/inbound/purchase-orders/:id/receive", "Receive units into stock & auto-create put-away task"),
            ("GET", "/api/inbound/putaway-tasks", "List dock-to-bin put-away tasks with SKU names"),
            ("PATCH", "/api/inbound/putaway-tasks/:id", "Move put-away task pending -> in_progress -> completed"),
        ],
        "features_be": [
            "PO lifecycle state machine (scheduled -> arrived -> receiving -> qc_pending -> completed)",
            "Cross-module stock increment on shipment receiving",
            "Automatic put-away task creation bound to SKU target bin",
            "Dock door assignment & expected vs received tracking",
            "Receiving accuracy & average dock-to-stock KPI rollup",
            "Full audit logging on PO creation, receive & put-away",
        ],
        "features_fe": [
            "4-card Inbound KPI header (open POs, QC, units, dock-to-stock)",
            "Purchase Orders table with progress bars & stage badges",
            "Create Purchase Order collapsible form",
            "One-click Receive Batch & advance status workflow buttons",
            "Put-Away Task Queue table with Start / Complete actions",
            "PO Stage Distribution BarChart (Recharts)",
        ],
        "prs": build_member_prs("M3", "inbound", [
            (1, "Phase 1: Backend", "BE", "module-scaffold", "Scaffold inbound module files & router skeleton", "modules/inbound/{routes,service,controller}.js", "Bootstrap", "Module mounts cleanly at /api/inbound"),
            (2, "Phase 1: Backend", "BE", "status-machine", "Define PO & put-away status transition constants", "modules/inbound/dock.js", "PR01", "Validates scheduled->arrived->receiving->qc->done"),
            (3, "Phase 1: Backend", "BE", "inbound-summary", "Implement inbound KPI summary aggregation service", "modules/inbound/service.js", "PR02", "Computes openPOs, qcPending, units & accuracy"),
            (4, "Phase 1: Backend", "BE", "summary-route", "Expose GET /api/inbound/summary endpoint", "modules/inbound/routes.js", "PR03", "HTTP 200 with all inbound KPI metrics"),
            (5, "Phase 1: Backend", "BE", "list-pos", "Implement filtered PO list with completionPct", "modules/inbound/{service,routes}.js", "PR02", "Filters by status & search (PO/supplier/dock)"),
            (6, "Phase 1: Backend", "BE", "po-validators", "Add PO creation & receive quantity validators", "modules/inbound/validators.js", "PR01", "Requires supplier, skuId, positive expectedQty"),
            (7, "Phase 1: Backend", "BE", "create-po", "Implement POST /api/inbound/purchase-orders", "modules/inbound/{service,routes}.js", "PR06", "Creates scheduled PO (201) & logs audit entry"),
            (8, "Phase 1: Backend", "BE", "po-status-patch", "Implement PATCH /api/inbound/purchase-orders/:id/status", "modules/inbound/{service,routes}.js", "PR02", "Validates status & auto-passes QC on complete"),
            (9, "Phase 1: Backend", "BE", "receive-logic", "Implement stock receiving & auto put-away generation", "modules/inbound/putaway.js", "PR06", "Updates SKU onHand & queues put-away task"),
            (10, "Phase 1: Backend", "BE", "receive-route", "Expose POST /api/inbound/purchase-orders/:id/receive", "modules/inbound/routes.js", "PR09", "Returns updated PO + newly created task (201)"),
            (11, "Phase 1: Backend", "BE", "list-putaway", "Expose GET /api/inbound/putaway-tasks endpoint", "modules/inbound/{service,routes}.js", "PR09", "Joins SKU name onto each put-away task"),
            (12, "Phase 1: Backend", "BE", "patch-putaway", "Expose PATCH /api/inbound/putaway-tasks/:id endpoint", "modules/inbound/{service,routes}.js", "PR11", "Records startedAt & logs PUTAWAY_UPDATED"),
            (13, "Phase 1: Backend", "BE", "controller-layer", "Wire controller layer & structured error responses", "modules/inbound/controller.js", "PR04-12", "Handles 404 PO/Task & 400 validation errors"),
            (14, "Phase 1: Backend", "BE", "be-unit-tests", "Add unit tests for PO transitions & receiving caps", "modules/inbound/__tests__/inbound.test.js", "PR13", "Verifies receivedQty never exceeds expectedQty"),
            (15, "Phase 2: Frontend", "FE", "api-client", "Create isolated inbound API client module", "frontend/.../inbound/api.js", "PR04-12", "Exports getSummary, getPOs, receivePO, etc."),
            (16, "Phase 2: Frontend", "FE", "dashboard-shell", "Build InboundDashboard container & state loader", "frontend/.../inbound/InboundDashboard.jsx", "PR15", "Loads summary, POs & put-away queue in parallel"),
            (17, "Phase 2: Frontend", "FE", "kpi-cards", "Create Inbound KPI header cards component", "frontend/.../inbound/components/InboundKpis.jsx", "PR16", "Open POs, QC pending, units, avg dock-to-stock"),
            (18, "Phase 2: Frontend", "FE", "po-table", "Build Purchase Orders table with progress bars", "frontend/.../inbound/components/PoTable.jsx", "PR16", "Displays received/expected ratio & status badge"),
            (19, "Phase 2: Frontend", "FE", "po-filters", "Add search & status dropdown filter toolbar", "frontend/.../inbound/components/PoFilters.jsx", "PR18", "Filters PO table cleanly by stage & query"),
            (20, "Phase 2: Frontend", "FE", "putaway-table", "Build Put-Away Task Queue table component", "frontend/.../inbound/components/PutAwayTable.jsx", "PR16", "Shows target bin, assignee & task status"),
            (21, "Phase 2: Frontend", "FE", "stage-chart", "Add PO Stage Distribution BarChart (Recharts)", "frontend/.../inbound/components/PoStageChart.jsx", "PR16", "Integer Y-axis counts per receiving stage"),
            (22, "Phase 3: Features", "FE", "create-po-form", "Add collapsible New Purchase Order form", "frontend/.../inbound/components/CreatePoForm.jsx", "PR07,18", "Selects dock door & persists scheduled PO"),
            (23, "Phase 3: Features", "FE", "receive-batch-btn", "Wire Receive Batch button to receive endpoint", "frontend/.../inbound/components/PoTable.jsx", "PR10,18", "Increments PO, adds stock & queues put-away"),
            (24, "Phase 3: Features", "FE", "advance-po-btn", "Add one-click PO stage advance action buttons", "frontend/.../inbound/components/PoTable.jsx", "PR08,18", "Moves PO through arrived->receiving->qc->done"),
            (25, "Phase 3: Features", "FE", "putaway-actions", "Wire Start & Complete buttons on put-away tasks", "frontend/.../inbound/components/PutAwayTable.jsx", "PR12,20", "Transitions pending->in_progress->completed"),
            (26, "Phase 3: Features", "FE", "dock-summary-strip", "Add dock door utilization badge strip (DOCK 1–4)", "frontend/.../inbound/components/DockStrip.jsx", "PR18", "Shows active PO count per dock door"),
            (27, "Phase 3: Features", "FE", "responsive-styles", "Add inbound module responsive styles & spacing", "frontend/.../inbound/styles.css", "PR17-22", "Clean horizontal scroll on narrow screens"),
            (28, "Phase 4: QA", "QA", "fe-error-states", "Add empty states & API error banner recovery", "frontend/.../inbound/InboundDashboard.jsx", "PR27", "Graceful UX when PO filter returns empty"),
            (29, "Phase 4: QA", "QA", "integration-test", "Add API integration tests for receive-to-putaway flow", "modules/inbound/__tests__/integration.test.js", "PR14", "Verifies PO create -> receive -> task complete"),
            (30, "Phase 4: QA", "QA", "module-docs", "Write inbound receiving runbook & dock SOP doc", "docs/plans/inbound-runbook.md", "PR29", "Documents PO states, QC rules & API contract"),
        ]),
    },
    {
        "filename": "Member4_Outbound_Fulfillment_30_PR_Plan.pdf",
        "member": "Member 4",
        "prefix": "M4",
        "module": "outbound",
        "dashboard": "Outbound / Fulfillment Operations Dashboard",
        "tagline": "Sales order pipeline, pick/pack/ship execution, SLA cutoffs, exceptions & carrier dispatches",
        "accent": colors.HexColor("#b45309"),
        "accent_light": colors.HexColor("#fffbeb"),
        "backend_dir": "backend/src/modules/outbound/",
        "frontend_dir": "frontend/src/modules/outbound/",
        "endpoints": [
            ("GET", "/api/outbound/summary", "Stage counts, pipeline value, SLA-at-risk & active dispatches"),
            ("GET", "/api/outbound/orders?status=&priority=&search=", "Filtered sales orders enriched with SKU names"),
            ("POST", "/api/outbound/orders", "Create sales order; reserves stock or flags short-stock exception"),
            ("PATCH", "/api/outbound/orders/:id/status", "Advance order pending -> picking -> packing -> ready -> shipped"),
            ("GET", "/api/outbound/dispatches", "Carrier dispatch queue with tracking numbers & customers"),
            ("PATCH", "/api/outbound/dispatches/:id/status", "Update dispatch staged -> in_transit -> delivered"),
        ],
        "features_be": [
            "Stock reservation check on order creation (auto-exception if short)",
            "Full fulfillment state machine with picker assignment",
            "Automatic stock deduction & tracking dispatch generation on ship",
            "SLA cutoff risk calculation (<3 hours remaining)",
            "Multi-filter order search (status, priority, customer, carrier)",
            "Carrier dispatch lifecycle & audit log tracking",
        ],
        "features_fe": [
            "4-card Outbound KPI header (active, SLA risk, exceptions, dispatches)",
            "Sales Order Pipeline table with priority badges & SLA cutoff times",
            "Create Sales Order form with instant exception warning display",
            "One-click advance actions (picking -> packing -> ready -> shipped)",
            "Carrier Dispatch Queue table with Dispatch / Delivered actions",
            "Fulfillment Stage Counts BarChart (Recharts)",
        ],
        "prs": build_member_prs("M4", "outbound", [
            (1, "Phase 1: Backend", "BE", "module-scaffold", "Scaffold outbound module files & router skeleton", "modules/outbound/{routes,service,controller}.js", "Bootstrap", "Module mounts cleanly at /api/outbound"),
            (2, "Phase 1: Backend", "BE", "pipeline-rules", "Define order & dispatch status transition rules", "modules/outbound/picking.js", "PR01", "Validates pending->picking->packing->ready->shipped"),
            (3, "Phase 1: Backend", "BE", "outbound-summary", "Implement outbound KPI summary & SLA risk service", "modules/outbound/service.js", "PR02", "Counts orders per stage & <3h SLA risk"),
            (4, "Phase 1: Backend", "BE", "summary-route", "Expose GET /api/outbound/summary endpoint", "modules/outbound/routes.js", "PR03", "HTTP 200 with counts, value, slaAtRisk"),
            (5, "Phase 1: Backend", "BE", "list-orders", "Implement filtered sales order list with SKU join", "modules/outbound/{service,routes}.js", "PR02", "Filters by status, priority & search query"),
            (6, "Phase 1: Backend", "BE", "order-validators", "Add sales order creation & status validators", "modules/outbound/validators.js", "PR01", "Requires customer, skuId & positive qty"),
            (7, "Phase 1: Backend", "BE", "stock-reserve", "Implement stock check & auto-exception on create", "modules/outbound/picking.js", "PR06", "Reserves stock if available; else flags exception"),
            (8, "Phase 1: Backend", "BE", "create-order", "Expose POST /api/outbound/orders endpoint", "modules/outbound/{service,routes}.js", "PR07", "Returns created order (201) & logs audit"),
            (9, "Phase 1: Backend", "BE", "dispatch-generator", "Build carrier dispatch & tracking ID generator", "modules/outbound/shipping.js", "PR02", "Creates unique trackingNo & dock assignment"),
            (10, "Phase 1: Backend", "BE", "order-status-patch", "Implement PATCH /api/outbound/orders/:id/status", "modules/outbound/{service,routes}.js", "PR09", "Deducts stock & creates dispatch on shipped"),
            (11, "Phase 1: Backend", "BE", "list-dispatches", "Expose GET /api/outbound/dispatches endpoint", "modules/outbound/{service,routes}.js", "PR09", "Joins customer name onto dispatch records"),
            (12, "Phase 1: Backend", "BE", "patch-dispatch", "Expose PATCH /api/outbound/dispatches/:id/status", "modules/outbound/{service,routes}.js", "PR11", "Transitions staged -> in_transit -> delivered"),
            (13, "Phase 1: Backend", "BE", "controller-layer", "Wire controller layer & structured error guards", "modules/outbound/controller.js", "PR04-12", "Handles 404 order/dispatch & 400 errors"),
            (14, "Phase 1: Backend", "BE", "be-unit-tests", "Add unit tests for stock reservation & SLA calc", "modules/outbound/__tests__/outbound.test.js", "PR13", "Passes short-stock & ship deduction tests"),
            (15, "Phase 2: Frontend", "FE", "api-client", "Create isolated outbound API client module", "frontend/.../outbound/api.js", "PR04-12", "Exports getSummary, getOrders, getDispatches"),
            (16, "Phase 2: Frontend", "FE", "dashboard-shell", "Build OutboundDashboard container & loader", "frontend/.../outbound/OutboundDashboard.jsx", "PR15", "Parallel fetches orders, dispatches & summary"),
            (17, "Phase 2: Frontend", "FE", "kpi-cards", "Create Outbound KPI summary cards component", "frontend/.../outbound/components/OutboundKpis.jsx", "PR16", "Active orders, SLA risk, exceptions, dispatches"),
            (18, "Phase 2: Frontend", "FE", "orders-table", "Build Sales Order Pipeline table component", "frontend/.../outbound/components/OrdersTable.jsx", "PR16", "Shows priority, carrier, SLA cutoff & status"),
            (19, "Phase 2: Frontend", "FE", "order-filters", "Add search, stage & priority filter toolbar", "frontend/.../outbound/components/OrderFilters.jsx", "PR18", "Filters orders live with zero page reload"),
            (20, "Phase 2: Frontend", "FE", "dispatch-table", "Build Carrier Dispatch Queue table component", "frontend/.../outbound/components/DispatchTable.jsx", "PR16", "Displays tracking code, dock door & status"),
            (21, "Phase 2: Frontend", "FE", "pipeline-chart", "Add Fulfillment Stage Counts BarChart (Recharts)", "frontend/.../outbound/components/PipelineChart.jsx", "PR16", "Shows live order counts across all 6 stages"),
            (22, "Phase 3: Features", "FE", "create-order-form", "Add collapsible New Sales Order form", "frontend/.../outbound/components/CreateOrderForm.jsx", "PR08,18", "Creates order & flags short-stock note inline"),
            (23, "Phase 3: Features", "FE", "advance-order-btn", "Wire one-click stage advance buttons on orders", "frontend/.../outbound/components/OrdersTable.jsx", "PR10,18", "Moves order to shipped & spawns dispatch row"),
            (24, "Phase 3: Features", "FE", "dispatch-actions", "Wire Dispatch & Delivered buttons on dispatch table", "frontend/.../outbound/components/DispatchTable.jsx", "PR12,20", "Updates carrier tracking status live"),
            (25, "Phase 3: Features", "FE", "exception-highlight", "Highlight short-stock notes & urgent SLA rows", "frontend/.../outbound/components/OrdersTable.jsx", "PR18", "Red visual note beneath exception badges"),
            (26, "Phase 3: Features", "FE", "picker-assignment", "Add quick picker name selector on picking stage", "frontend/.../outbound/components/OrdersTable.jsx", "PR23", "Persists assigned picker via PATCH status"),
            (27, "Phase 3: Features", "FE", "responsive-styles", "Add outbound module responsive styles & table wrap", "frontend/.../outbound/styles.css", "PR17-22", "Smooth mobile & tablet layout"),
            (28, "Phase 4: QA", "QA", "fe-error-states", "Add empty states & API error banner recovery", "frontend/.../outbound/OutboundDashboard.jsx", "PR27", "Graceful UI for empty filters or API errors"),
            (29, "Phase 4: QA", "QA", "integration-test", "Add API integration tests for order-to-ship flow", "modules/outbound/__tests__/integration.test.js", "PR14", "Verifies create -> pick -> ship -> dispatch"),
            (30, "Phase 4: QA", "QA", "module-docs", "Write outbound fulfillment runbook & SLA guide", "docs/plans/outbound-runbook.md", "PR29", "Documents reservation rules, SLA & demo steps"),
        ]),
    },
]


def make_styles(accent):
    base = getSampleStyleSheet()
    return {
        "banner_title": ParagraphStyle(
            "BannerTitle", parent=base["Title"], fontSize=18, leading=22,
            textColor=colors.white, spaceAfter=4, alignment=0
        ),
        "banner_sub": ParagraphStyle(
            "BannerSub", parent=base["Normal"], fontSize=9.5, leading=13,
            textColor=colors.HexColor("#e2e8f0"), alignment=0
        ),
        "h2": ParagraphStyle(
            "H2", parent=base["Heading2"], fontSize=12.5, leading=16,
            textColor=accent, spaceBefore=10, spaceAfter=5
        ),
        "body": ParagraphStyle(
            "Body", parent=base["Normal"], fontSize=8.5, leading=12,
            textColor=colors.HexColor("#334155")
        ),
        "cell": ParagraphStyle(
            "Cell", parent=base["Normal"], fontSize=7.4, leading=9.5,
            textColor=colors.HexColor("#1e293b")
        ),
        "cell_bold": ParagraphStyle(
            "CellBold", parent=base["Normal"], fontSize=7.4, leading=9.5,
            fontName="Helvetica-Bold", textColor=colors.HexColor("#0f172a")
        ),
        "cell_hdr": ParagraphStyle(
            "CellHdr", parent=base["Normal"], fontSize=7.6, leading=9.5,
            fontName="Helvetica-Bold", textColor=colors.white
        ),
        "code": ParagraphStyle(
            "Code", parent=base["Normal"], fontSize=7.1, leading=9.2,
            fontName="Courier", textColor=colors.HexColor("#0f172a")
        ),
    }


def make_header_footer(member_label, dashboard_name, accent):
    def draw(canvas, doc):
        canvas.saveState()
        w, h = doc.pagesize
        # subtle top rule
        canvas.setStrokeColor(accent)
        canvas.setLineWidth(1.5)
        canvas.line(0.45 * inch, h - 0.34 * inch, w - 0.45 * inch, h - 0.34 * inch)
        canvas.setFont("Helvetica-Bold", 7.5)
        canvas.setFillColor(accent)
        canvas.drawString(0.45 * inch, h - 0.28 * inch, f"SMART WAREHOUSE & INVENTORY MANAGEMENT  |  {member_label.upper()} — {dashboard_name.upper()}")
        # footer
        canvas.setStrokeColor(colors.HexColor("#cbd5e1"))
        canvas.setLineWidth(0.6)
        canvas.line(0.45 * inch, 0.38 * inch, w - 0.45 * inch, 0.38 * inch)
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(colors.HexColor("#64748b"))
        canvas.drawString(0.45 * inch, 0.24 * inch, "Zero-Merge-Conflict 4-Member Architecture  •  Project: D:\\smart-warehouse-inventory-management")
        canvas.drawRightString(w - 0.45 * inch, 0.24 * inch, f"Page {doc.page}")
        canvas.restoreState()
    return draw


def generate_member_pdf(m):
    out_path = os.path.join(OUT_DIR, m["filename"])
    doc = SimpleDocTemplate(
        out_path,
        pagesize=landscape(letter),
        leftMargin=0.45 * inch,
        rightMargin=0.45 * inch,
        topMargin=0.48 * inch,
        bottomMargin=0.48 * inch,
    )
    st = make_styles(m["accent"])
    story = []

    # Cover banner
    banner_data = [[
        Paragraph(f"{m['member']}: {m['dashboard']}", st["banner_title"]),
    ], [
        Paragraph(f"{m['tagline']}<br/><b>30-PR End-to-End Implementation Plan</b>  •  Exclusive Module: <b>{m['module']}</b>  •  Branch Prefix: <b>feat/{m['module']}/prXX-*</b>", st["banner_sub"]),
    ]]
    banner = Table(banner_data, colWidths=[10.1 * inch])
    banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), m["accent"]),
        ("TOPPADDING", (0, 0), (-1, 0), 14),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 13),
        ("LEFTPADDING", (0, 0), (-1, -1), 16),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
    ]))
    story.append(banner)
    story.append(Spacer(1, 10))

    # Ownership summary cards
    meta_rows = [[
        Paragraph("<b>Exclusive Backend Path (ALLOWED)</b>", st["cell_bold"]),
        Paragraph("<b>Exclusive Frontend Path (ALLOWED)</b>", st["cell_bold"]),
        Paragraph("<b>Frozen Shared Core (DO NOT EDIT)</b>", st["cell_bold"]),
        Paragraph("<b>Total PR Allocation</b>", st["cell_bold"]),
    ], [
        Paragraph(m["backend_dir"], st["code"]),
        Paragraph(m["frontend_dir"], st["code"]),
        Paragraph("server.js, store.js, seedData.js, App.jsx, index.css, api/client.js, components/ui/", st["code"]),
        Paragraph("<b>30 PRs</b><br/>14 BE  |  13 FE  |  3 QA", st["cell"]),
    ]]
    meta_tbl = Table(meta_rows, colWidths=[2.35 * inch, 2.35 * inch, 3.8 * inch, 1.6 * inch])
    meta_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), m["accent_light"]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(meta_tbl)
    story.append(Spacer(1, 8))

    # Feature scope side by side
    story.append(Paragraph("1. Assigned Backend &amp; Frontend Feature Scope", st["h2"]))
    feat_rows = [[
        Paragraph("Backend Features &amp; Responsibilities", st["cell_hdr"]),
        Paragraph("Frontend Features &amp; UI Components", st["cell_hdr"]),
    ], [
        Paragraph("<br/>".join([f"• {x}" for x in m["features_be"]]), st["cell"]),
        Paragraph("<br/>".join([f"• {x}" for x in m["features_fe"]]), st["cell"]),
    ]]
    feat_tbl = Table(feat_rows, colWidths=[5.05 * inch, 5.05 * inch])
    feat_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#f8fafc")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(feat_tbl)
    story.append(Spacer(1, 6))

    # API contracts
    story.append(Paragraph("2. REST API Contracts", st["h2"]))
    ep_rows = [[
        Paragraph("Method", st["cell_hdr"]),
        Paragraph("Endpoint", st["cell_hdr"]),
        Paragraph("Description / Response Contract", st["cell_hdr"]),
    ]]
    for method, path, desc in m["endpoints"]:
        ep_rows.append([
            Paragraph(f"<b>{method}</b>", st["cell_bold"]),
            Paragraph(path, st["code"]),
            Paragraph(desc, st["cell"]),
        ])
    ep_tbl = Table(ep_rows, colWidths=[0.85 * inch, 3.65 * inch, 5.6 * inch])
    ep_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), m["accent"]),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.45, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(ep_tbl)
    story.append(Spacer(1, 8))

    # End-to-End Flow
    story.append(Paragraph("3. End-to-End Zero-Conflict Implementation Flow", st["h2"]))
    flow_rows = [[
        Paragraph("<b>Phase 0: Bootstrap (Frozen)</b><br/>Shared Express server, seeded store, React shell &amp; fixed module mounts tagged <i>v0.1.0-bootstrap</i>.", st["cell"]),
        Paragraph("<b>Phase 1: Backend (PR 01–14)</b><br/>Isolated services, validators, routes, error handling &amp; Node unit tests inside owned backend folder.", st["cell"]),
        Paragraph("<b>Phase 2: Core UI (PR 15–21)</b><br/>API client, KPI cards, Recharts charts, tables &amp; filters inside owned frontend module folder.", st["cell"]),
        Paragraph("<b>Phase 3: Features (PR 22–27)</b><br/>Interactive forms, inline actions, exports, custom hooks &amp; responsive styles.", st["cell"]),
        Paragraph("<b>Phase 4: QA &amp; Docs (PR 28–30)</b><br/>Empty/error states, API integration tests, runbook doc &amp; final merge check.", st["cell"]),
    ]]
    flow_tbl = Table(flow_rows, colWidths=[2.02 * inch] * 5)
    flow_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), m["accent_light"]),
        ("GRID", (0, 0), (-1, -1), 0.6, m["accent"]),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(flow_tbl)

    story.append(PageBreak())

    # 30-PR Table
    story.append(Paragraph(f"4. Complete 30-PR Execution Plan — {m['member']} ({m['dashboard']})", st["h2"]))
    story.append(Paragraph(
        "Every PR below touches <b>only</b> files owned by this member. Rebase onto <b>main</b> before merging; CI rejects edits outside exclusive folders.",
        st["body"]
    ))
    story.append(Spacer(1, 6))

    pr_rows = [[
        Paragraph("PR ID", st["cell_hdr"]),
        Paragraph("Phase", st["cell_hdr"]),
        Paragraph("Type", st["cell_hdr"]),
        Paragraph("Branch Name", st["cell_hdr"]),
        Paragraph("PR Title &amp; Deliverable", st["cell_hdr"]),
        Paragraph("Exclusive Files Touched", st["cell_hdr"]),
        Paragraph("Dep.", st["cell_hdr"]),
        Paragraph("Acceptance Criteria", st["cell_hdr"]),
    ]]
    for pr in m["prs"]:
        pr_rows.append([
            Paragraph(f"<b>{pr['id']}</b>", st["cell_bold"]),
            Paragraph(pr["phase"].replace("Phase ", "P"), st["cell"]),
            Paragraph(f"<b>{pr['layer']}</b>", st["cell_bold"]),
            Paragraph(pr["branch"], st["code"]),
            Paragraph(pr["title"], st["cell"]),
            Paragraph(pr["files"], st["code"]),
            Paragraph(pr["dep"], st["cell"]),
            Paragraph(pr["ac"], st["cell"]),
        ])

    pr_tbl = Table(
        pr_rows,
        colWidths=[0.68 * inch, 0.80 * inch, 0.36 * inch, 1.85 * inch, 2.00 * inch, 1.98 * inch, 0.62 * inch, 1.81 * inch],
        repeatRows=1,
    )
    pr_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 3.3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(pr_tbl)

    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=0.6, color=colors.HexColor("#cbd5e1")))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "<b>Pre-Merge Zero-Conflict Checklist:</b>  "
        "[ ] PR modifies ONLY files inside my exclusive directories  •  "
        "[ ] Branch rebased on latest main (no stale commits)  •  "
        "[ ] Frontend builds cleanly (npm.cmd run build)  •  "
        "[ ] Backend route returns expected HTTP status &amp; JSON shape  •  "
        "[ ] No modifications to frozen shared files without Tech Lead approval.",
        st["body"]
    ))

    cb = make_header_footer(m["member"], m["dashboard"], m["accent"])
    doc.build(story, onFirstPage=cb, onLaterPages=cb)
    print(f"Generated: {out_path}")


def generate_master_pdf():
    out_path = os.path.join(OUT_DIR, "Master_Team_Architecture_Zero_Conflict_Plan.pdf")
    accent = colors.HexColor("#0f172a")
    doc = SimpleDocTemplate(
        out_path,
        pagesize=landscape(letter),
        leftMargin=0.45 * inch,
        rightMargin=0.45 * inch,
        topMargin=0.48 * inch,
        bottomMargin=0.48 * inch,
    )
    st = make_styles(accent)
    story = []

    banner = Table([
        [Paragraph("Smart Warehouse &amp; Inventory Management — Master Team Blueprint", st["banner_title"])],
        [Paragraph("4 Dashboards  •  4 Team Members  •  120 Total PRs (30 PRs Each)  •  Zero-Merge-Conflict Plug-In Architecture", st["banner_sub"])],
    ], colWidths=[10.1 * inch])
    banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), accent),
        ("TOPPADDING", (0, 0), (-1, 0), 14),
        ("BOTTOMPADDING", (0, 1), (-1, 1), 13),
        ("LEFTPADDING", (0, 0), (-1, -1), 16),
    ]))
    story.append(banner)
    story.append(Spacer(1, 10))

    story.append(Paragraph("1. Strict File Ownership Matrix (Zero Merge Conflicts Guarantee)", st["h2"]))
    own_rows = [[
        Paragraph("Member", st["cell_hdr"]),
        Paragraph("Assigned Dashboard", st["cell_hdr"]),
        Paragraph("Backend Exclusive Directory", st["cell_hdr"]),
        Paragraph("Frontend Exclusive Directory", st["cell_hdr"]),
        Paragraph("API Base Path", st["cell_hdr"]),
        Paragraph("PRs", st["cell_hdr"]),
    ]]
    for m in MEMBERS:
        own_rows.append([
            Paragraph(f"<b>{m['member']}</b>", st["cell_bold"]),
            Paragraph(m["dashboard"], st["cell"]),
            Paragraph(m["backend_dir"], st["code"]),
            Paragraph(m["frontend_dir"], st["code"]),
            Paragraph(f"/api/{m['module']}", st["code"]),
            Paragraph("<b>30</b>", st["cell_bold"]),
        ])
    own_tbl = Table(own_rows, colWidths=[0.95 * inch, 2.5 * inch, 2.3 * inch, 2.3 * inch, 1.45 * inch, 0.6 * inch])
    own_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d4ed8")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(own_tbl)
    story.append(Spacer(1, 10))

    story.append(Paragraph("2. Shared Core Freeze Rules (How We Achieve 0% Merge Conflicts)", st["h2"]))
    rules = [
        ("Bootstrap Lock:", "After initial commit (tag: v0.1.0-bootstrap), backend/src/server.js, store.js, seedData.js, frontend/src/App.jsx, index.css, api/client.js and components/ui/ are frozen."),
        ("Plug-In Mounting:", "All 4 dashboard routers (/api/executive, /api/inventory, /api/inbound, /api/outbound) and sidebar views are pre-wired once during bootstrap. No member ever edits server.js or App.jsx."),
        ("Isolated Styling & Tests:", "Each member places custom CSS, hooks, subcomponents, and test files strictly inside their own module folder."),
        ("Git Workflow:", "Branch naming: feat/&lt;module&gt;/prXX-&lt;slug&gt;. Keep PRs small (~1 feature/file each), rebase onto main daily, squash-merge after green CI."),
        ("Cross-Module Contract Changes:", "Any needed change to seedData.js or store.js goes through a single Tech Lead PR (prefix: core/schema-*) announced before members rebase."),
    ]
    rule_rows = [[Paragraph(f"<b>{k}</b>", st["cell_bold"]), Paragraph(v, st["cell"])] for k, v in rules]
    rule_tbl = Table(rule_rows, colWidths=[2.0 * inch, 8.1 * inch])
    rule_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ("GRID", (0, 0), (-1, -1), 0.45, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(rule_tbl)
    story.append(Spacer(1, 10))

    story.append(Paragraph("3. Parallel End-to-End Sprint Timeline (All 4 Members Running Concurrently)", st["h2"]))
    sprint_rows = [[
        Paragraph("Week / Sprint", st["cell_hdr"]),
        Paragraph("PR Range (Each)", st["cell_hdr"]),
        Paragraph("Total PRs", st["cell_hdr"]),
        Paragraph("Parallel Focus Across All 4 Dashboards", st["cell_hdr"]),
        Paragraph("Integration Gate", st["cell_hdr"]),
    ], [
        Paragraph("<b>Day 0</b>", st["cell_bold"]),
        Paragraph("Bootstrap", st["cell"]),
        Paragraph("1", st["cell_bold"]),
        Paragraph("Scaffold repo, Express server, JSON store, Vite shell, frozen route mounts", st["cell"]),
        Paragraph("Tag v0.1.0-bootstrap", st["cell"]),
    ], [
        Paragraph("<b>Sprint 1 (Wk 1–2)</b>", st["cell_bold"]),
        Paragraph("PR 01 – PR 14", st["cell"]),
        Paragraph("56", st["cell_bold"]),
        Paragraph("Backend modules: services, validators, routes, error handling &amp; unit tests", st["cell"]),
        Paragraph("All /api/* endpoints 200 OK", st["cell"]),
    ], [
        Paragraph("<b>Sprint 2 (Wk 3)</b>", st["cell_bold"]),
        Paragraph("PR 15 – PR 21", st["cell"]),
        Paragraph("28", st["cell_bold"]),
        Paragraph("Core frontend UI: API clients, KPI cards, tables, filters &amp; Recharts visuals", st["cell"]),
        Paragraph("All 4 dashboards render live data", st["cell"]),
    ], [
        Paragraph("<b>Sprint 3 (Wk 4)</b>", st["cell_bold"]),
        Paragraph("PR 22 – PR 27", st["cell"]),
        Paragraph("24", st["cell_bold"]),
        Paragraph("Interactive flows: create forms, receive/ship actions, stock adjust, CSV export", st["cell"]),
        Paragraph("End-to-end mutations verified", st["cell"]),
    ], [
        Paragraph("<b>Sprint 4 (Wk 5)</b>", st["cell_bold"]),
        Paragraph("PR 28 – PR 30", st["cell"]),
        Paragraph("12", st["cell_bold"]),
        Paragraph("Error states, API integration tests, module runbooks &amp; final release QA", st["cell"]),
        Paragraph("Release v1.0.0 ready", st["cell"]),
    ]]
    sprint_tbl = Table(sprint_rows, colWidths=[1.35 * inch, 1.2 * inch, 0.8 * inch, 4.65 * inch, 2.1 * inch])
    sprint_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), accent),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.45, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 5.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(sprint_tbl)
    story.append(Spacer(1, 10))

    story.append(Paragraph("4. Local Runbook &amp; Deliverables Index", st["h2"]))
    story.append(Paragraph(
        "• <b>Project Location:</b> D:\\smart-warehouse-inventory-management<br/>"
        "• <b>Backend API:</b> cd backend && npm.cmd start  (http://localhost:4000)<br/>"
        "• <b>Frontend App:</b> cd frontend && npm.cmd run dev  (http://localhost:5173)<br/>"
        "• <b>Individual Member PDFs:</b> Member1_Executive_Overview_30_PR_Plan.pdf, "
        "Member2_Inventory_Stock_Alerts_30_PR_Plan.pdf, "
        "Member3_Inbound_Receiving_30_PR_Plan.pdf, "
        "Member4_Outbound_Fulfillment_30_PR_Plan.pdf",
        st["body"]
    ))

    cb = make_header_footer("Master Architecture", "4-Member Zero-Conflict Plan (120 PRs)", accent)
    doc.build(story, onFirstPage=cb, onLaterPages=cb)
    print(f"Generated: {out_path}")


if __name__ == "__main__":
    generate_master_pdf()
    for member in MEMBERS:
        generate_member_pdf(member)
    print("All 5 PDFs generated successfully.")
