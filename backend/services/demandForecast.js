const { istDay } = require('./accountingReport');

const dayMs = 86400000;
const weekMs = 7 * dayMs;

function currentWeek(now = new Date()) {
  const date = new Date(istDay(now) + 'T00:00:00+05:30');
  const weekday = new Date(+date + 330 * 60000).getUTCDay();
  return new Date(+date - (weekday + 6) % 7 * dayMs);
}

function movingAverage(values) {
  return values.slice(-4).reduce((sum, value) => sum + value, 0) / 4;
}

function weightedAverage(values) {
  return values.slice(-4).reduce((sum, value, index) => sum + value * (index + 1), 0) / 10;
}

const estimators = [
  { model: 'four_week_average', estimate: movingAverage },
  { model: 'recency_weighted_average', estimate: weightedAverage },
];

function forecast(values, leadDays, available) {
  const base = { weeks: values.length, averageWeekly: null, backtestError: null, suggestedRestock: null };
  if (values.length < 12 || values.filter(value => value > 0).length < 6)
    return { ...base, reliability: 'insufficient_history' };
  const holdoutStart = values.length - 4;
  const holdoutDemand = values.slice(holdoutStart).reduce((sum, value) => sum + value, 0);
  if (!holdoutDemand) return { ...base, reliability: 'insufficient_recent_sales' };
  const candidates = estimators.map(({ model, estimate }) => {
    const absolute = values.slice(holdoutStart).reduce((sum, actual, offset) =>
      sum + Math.abs(actual - estimate(values.slice(0, holdoutStart + offset))), 0);
    return { model, error: absolute / holdoutDemand, prediction: estimate(values) };
  });
  const best = candidates.sort((a, b) => a.error - b.error)[0];
  const reliable = best.error <= 0.5;
  const stockNeed = Math.ceil(best.prediction * leadDays / 7);
  return {
    ...base, model: best.model,
    reliability: reliable ? 'baseline_available' : 'unstable',
    backtestError: Math.round(best.error * 100),
    averageWeekly: reliable ? Math.round(best.prediction * 100) / 100 : null,
    suggestedRestock: reliable ? Math.max(0, stockNeed - available) : null,
  };
}

module.exports = { currentWeek, weekMs, forecast };
