import { getDb } from '../../db/store.js';
import {
  buildSupplierScorecards,
  detectDockConflicts,
  planReceivingThroughput,
  summarizeDockSchedule
} from './supplierScorecard.js';
export function handleGetSupplierScorecards(req, res, next) {
  try {
    const db = getDb();
    const tierFilter = String(req.query.tier || '').trim();
    let cards = buildSupplierScorecards(db.purchaseOrders);
    if (tierFilter) {
      cards = cards.filter((c) => c.tier.toLowerCase() === tierFilter.toLowerCase());
    }
    res.status(200).json(cards);
  } catch (err) {
    next(err);
  }
}
export function handleGetDockSchedule(_req, res, next) {
  try {
    const db = getDb();
    res.status(200).json(summarizeDockSchedule(db.purchaseOrders));
  } catch (err) {
    next(err);
  }
}
export function handleGetDockConflicts(req, res, next) {
  try {
    const db = getDb();
    const slotMinutes = Math.max(15, Number(req.query.slotMinutes) || 90);
    const conflicts = detectDockConflicts(db.purchaseOrders, slotMinutes);
    res.status(200).json({ slotMinutes, count: conflicts.length, conflicts });
  } catch (err) {
    next(err);
  }
}
export function handleGetThroughputPlan(req, res, next) {
  try {
    const db = getDb();
    const rate = Math.max(1, Number(req.query.rate) || 65);
    const crews = Math.max(1, Number(req.query.crews) || 2);
    res.status(200).json(planReceivingThroughput(db.purchaseOrders, rate, crews));
  } catch (err) {
    next(err);
  }
}
