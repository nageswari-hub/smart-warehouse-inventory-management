import { getDb } from '../../db/store.js';
import {
  buildPickWaves,
  buildCarrierSlaSummary,
  estimateLaborRequirement,
  recommendCarton
} from './wavePlanner.js';
export function handleGetPickWaves(req, res, next) {
  try {
    const db = getDb();
    const maxWaveOrders = Math.max(1, Number(req.query.maxWaveOrders) || 4);
    const pickRatePerHour = Math.max(10, Number(req.query.pickRatePerHour) || 80);
    res.status(200).json(buildPickWaves(db.salesOrders, maxWaveOrders, pickRatePerHour));
  } catch (err) {
    next(err);
  }
}
export function handleGetCarrierSla(_req, res, next) {
  try {
    const db = getDb();
    res.status(200).json(buildCarrierSlaSummary(db.salesOrders, db.dispatches));
  } catch (err) {
    next(err);
  }
}
export function handleGetLaborForecast(req, res, next) {
  try {
    const db = getDb();
    const unitsPerPickerHour = Math.max(5, Number(req.query.unitsPerPickerHour) || 55);
    res.status(200).json(estimateLaborRequirement(db.salesOrders, unitsPerPickerHour));
  } catch (err) {
    next(err);
  }
}
export function handleRecommendCarton(req, res, next) {
  try {
    const qty = Math.max(1, Number(req.query.qty) || 1);
    res.status(200).json({ qty, carton: recommendCarton(qty) });
  } catch (err) {
    next(err);
  }
}
