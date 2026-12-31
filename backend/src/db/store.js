import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedData } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data.json');

let memoryDb = null;

function ensureLoaded() {
  if (memoryDb) return memoryDb;
  if (fs.existsSync(DATA_FILE)) {
    try {
      memoryDb = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      return memoryDb;
    } catch {
      memoryDb = createSeedData();
      saveDb(memoryDb);
      return memoryDb;
    }
  }
  memoryDb = createSeedData();
  saveDb(memoryDb);
  return memoryDb;
}

export function getDb() {
  return ensureLoaded();
}

export function saveDb(db = memoryDb) {
  memoryDb = db;
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  return memoryDb;
}

export function resetDb() {
  memoryDb = createSeedData();
  saveDb(memoryDb);
  return memoryDb;
}

export function nextId(prefix) {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function appendAudit(moduleName, action, detail) {
  const db = ensureLoaded();
  db.auditLogs.unshift({
    id: nextId('LOG'),
    module: moduleName,
    action,
    detail,
    timestamp: new Date().toISOString()
  });
  if (db.auditLogs.length > 60) {
    db.auditLogs = db.auditLogs.slice(0, 60);
  }
  saveDb(db);
}
