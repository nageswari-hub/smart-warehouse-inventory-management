import { getDb } from '../../db/store.js';
import {
  buildCycleCountSchedule,
  buildReorderRecommendations,
  computeCountVariance,
  summarizeShrinkage
} from './cycleCount.js';
export function handleGetCycleCountSchedule(req, res, next) {
  try {
    const db = getDb();
    const priorityFilter = String(req.query.priority || '').trim();
    let schedule = buildCycleCountSchedule(db.skus);
    if (priorityFilter) {
      schedule = schedule.filter((item) => item.priority === priorityFilter);
    }
    res.status(200).json(schedule);
  } catch (err) {
    next(err);
  }
}
export function handleEvaluateCycleCounts(req, res, next) {
  try {
    const db = getDb();
    const entries = Array.isArray(req.body?.counts) ? req.body.counts : [];
    const variances = [];
    for (const entry of entries) {
      const sku = db.skus.find((s) => s.id === entry.skuId);
      if (!sku) continue;
      variances.push(computeCountVariance(sku, entry.physicalQty));
    }
    res.status(200).json({
      summary: summarizeShrinkage(variances),
      variances
    });
  } catch (err) {
    next(err);
  }
}
export function handleGetReorderRecommendations(req, res, next) {
  try {
    const db = getDb();
    const leadTimeDays = Math.max(1, Number(req.query.leadTimeDays) || 7);
    const onlyNeeded = req.query.onlyNeeded === 'true';
    let recs = buildReorderRecommendations(db.skus, leadTimeDays);
    if (onlyNeeded) {
      recs = recs.filter((r) => r.needsOrder);
    }
    const totalEstimatedSpend = recs.reduce((sum, r) => sum + r.estimatedSpend, 0);
    res.status(200).json({ leadTimeDays, totalEstimatedSpend, recommendations: recs });
  } catch (err) {
    next(err);
  }
}
