const Order = require('../models/Order');
const PosSale = require('../models/PosSale');
const { MaliBooking } = require('../models/MaliBooking');
const GardenProject = require('../models/GardenProject');
const { Purchase, Expense } = require('../models/Accounting');

const istOffset = 330 * 60000;
const istDay = date => new Date(+date + istOffset).toISOString().slice(0, 10);

function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day;
}

const blank = () => ({ receipts: 0, refunds: 0, discounts: 0, outgoings: 0, net: 0 });

async function report({ from, through, group }) {
  const start = new Date(from + 'T00:00:00+05:30');
  const until = new Date(+new Date(through + 'T00:00:00+05:30') + 86400000);
  const interval = { $gte: start, $lt: until };
  const buckets = new Map();

  function add(date, source, method, field, amount) {
    if (!date || date < start || date >= until || !Number.isSafeInteger(amount) || amount <= 0) return;
    const period = istDay(date).slice(0, group === 'year' ? 4 : group === 'month' ? 7 : 10);
    const id = [period, source, method].join(':');
    const row = buckets.get(id) || { period, source, method, ...blank() };
    row[field] += amount;
    row.net = row.receipts - row.refunds - row.outgoings;
    buckets.set(id, row);
  }

  for await (const order of Order.find({
    $or: [{ collectedAt: interval }, { refundedAt: interval }],
  }).select('collectedAt refundedAt totalAmount discount paymentMethod collectedMethod').lean().cursor()) {
    const method = order.paymentMethod === 'razorpay_test' ? 'sandbox' : order.collectedMethod || 'offline_unspecified';
    add(order.collectedAt, 'online_merchandise', method, 'receipts', Math.round(order.totalAmount * 100));
    add(order.collectedAt, 'online_merchandise', method, 'discounts', Math.round(order.discount * 100));
    add(order.refundedAt, 'online_merchandise', method, 'refunds', Math.round(order.totalAmount * 100));
  }
  for await (const sale of PosSale.find({
    $or: [{ createdAt: interval }, { returnedAt: interval }],
  }).select('createdAt returnedAt tender totalPaise discountPaise').lean().cursor()) {
    add(sale.createdAt, 'counter_merchandise', sale.tender, 'receipts', sale.totalPaise);
    add(sale.createdAt, 'counter_merchandise', sale.tender, 'discounts', sale.discountPaise);
    add(sale.returnedAt, 'counter_merchandise', sale.tender, 'refunds', sale.totalPaise);
  }
  for (const model of [MaliBooking, GardenProject]) {
    for await (const entry of model.find({
      $or: [{ 'payments.recordedAt': interval }, { 'payments.refundedAt': interval }],
    }).select('payments service.consultationMode').lean().cursor()) {
      const source = model === GardenProject ? 'garden_projects' : entry.service?.consultationMode ? 'plant_doctor' : 'gardening';
      for (const payment of entry.payments) {
        const method = payment.method === 'razorpay_test' ? 'sandbox' : payment.method || 'offline_unspecified';
        add(payment.recordedAt, source, method, 'receipts', payment.amount);
        add(payment.refundedAt, source, method, 'refunds', payment.amount);
      }
    }
  }
  for await (const purchase of Purchase.find({ 'payments.recordedAt': interval }).select('payments').lean().cursor()) {
    for (const payment of purchase.payments) add(payment.recordedAt, 'supplier_purchases', payment.method, 'outgoings', payment.amount);
  }
  for await (const cost of Expense.find({ recordedAt: interval }).select('recordedAt method amount kind').lean().cursor()) {
    add(cost.recordedAt, 'expense_' + cost.kind, cost.method, 'outgoings', cost.amount);
  }
  const rows = [...buckets.values()].sort((a, b) => a.period.localeCompare(b.period) || a.source.localeCompare(b.source) || a.method.localeCompare(b.method));
  const operating = rows.filter(row => row.method !== 'sandbox').reduce((totals, row) => {
    for (const key of Object.keys(totals)) totals[key] += row[key];
    return totals;
  }, blank());
  return { from, through, group, totals: operating, rows };
}

module.exports = { report, istDay, validDay };
