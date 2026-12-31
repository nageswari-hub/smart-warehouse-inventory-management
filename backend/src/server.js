import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requestLogger } from './middleware/logger.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { getDb, resetDb } from './db/store.js';
// Fixed plug-in mounts (FROZEN after bootstrap to guarantee zero merge conflicts)
import executiveRoutes from './modules/executive/routes.js';
import inventoryRoutes from './modules/inventory/routes.js';
import inboundRoutes from './modules/inbound/routes.js';
import outboundRoutes from './modules/outbound/routes.js';
const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors());
app.use(express.json());
app.use(requestLogger);
// Initialize seeded data store on startup
getDb();
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'smart-warehouse-backend',
    timestamp: new Date().toISOString(),
    modules: ['executive', 'inventory', 'inbound', 'outbound']
  });
});
app.get('/api/modules', (_req, res) => {
  res.json([
    { id: 'executive', name: 'Executive Overview', owner: 'Member 1', basePath: '/api/executive' },
    { id: 'inventory', name: 'Inventory & Stock Alerts', owner: 'Member 2', basePath: '/api/inventory' },
    { id: 'inbound', name: 'Inbound & Receiving', owner: 'Member 3', basePath: '/api/inbound' },
    { id: 'outbound', name: 'Outbound & Fulfillment', owner: 'Member 4', basePath: '/api/outbound' }
  ]);
});
app.post('/api/admin/reset', (_req, res) => {
  resetDb();
  res.json({ ok: true, message: 'Database reset to initial seed state' });
});
app.use('/api/executive', executiveRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/inbound', inboundRoutes);
app.use('/api/outbound', outboundRoutes);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}
app.use(notFoundHandler);
app.use(errorHandler);
app.listen(PORT, () => {
  console.log(`Smart Warehouse API running on http://localhost:${PORT}`);
});
