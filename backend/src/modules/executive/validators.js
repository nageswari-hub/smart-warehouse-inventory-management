export function validateTrendsQuery(req, res, next) {
  const { days } = req.query;
  if (days === undefined) return next();
  const num = Number(days);
  if (!Number.isInteger(num) || num <= 0 || num > 30) {
    return res.status(400).json({
      error: 'INVALID_DAYS',
      message: 'Query param "days" must be an integer between 1 and 30'
    });
  }
  next();
}
