const express = require('express');
const mongoose = require('mongoose');
const { Supplier, Purchase, Expense, AccountingProfile } = require('../models/Accounting');
const { report, istDay, validDay } = require('../services/accountingReport');
const { isRupeeAmount } = require('../utils/money');

const router = express.Router();
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const text = (value, max, required = true) => typeof value === 'string' && value.trim().length <= max && (!required || value.trim().length > 0);
const money = value => isRupeeAmount(value) && value <= 10000000;
const paise = rupees => Math.round(rupees * 100);
const keyValid = value => typeof value === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(value);
const methods = ['cash', 'offline_upi', 'bank_transfer'];
const gstValid = value => value === '' || (typeof value === 'string' && /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(value));
const employee = req => (req.owner || req.manager)._id;

router.get('/profile', wrap(async (_req, res) => {
  const profile = await AccountingProfile.findById('nursery').select('legalName gstin address stateCode').lean();
  res.json({ profile });
}));
router.put('/profile', wrap(async (req, res) => {
  if (!req.owner) return fail(res, 403, 'Owner access required.');
  const { legalName, address, gstin = '', stateCode = '' } = req.body;
  if (!text(legalName, 150) || !text(address, 500) || !gstValid(gstin) || typeof stateCode !== 'string' ||
      (gstin ? gstin.slice(0, 2) !== stateCode : Boolean(stateCode)))
    return fail(res, 400, 'Check the legal name, address and optional GSTIN and state code.');
  const profile = await AccountingProfile.findByIdAndUpdate('nursery', {
    $set: { legalName: legalName.trim(), address: address.trim(), gstin, stateCode, updatedBy: req.owner._id },
  }, { upsert: true, returnDocument: 'after' }).select('legalName gstin address stateCode').lean();
  res.json({ profile });
}));
router.get('/suppliers', wrap(async (req, res) => {
  if (req.query.before && !id(req.query.before)) return fail(res, 400, 'Invalid page cursor.');
  const suppliers = await Supplier.find(req.query.before ? { _id: { $lt: req.query.before } } : {})
    .sort({ _id: -1 }).limit(31).lean();
  const visible = suppliers.slice(0, 30);
  const balances = await Purchase.aggregate([
    { $match: { supplier: { $in: visible.map(supplier => supplier._id) }, outstanding: { $gt: 0 } } },
    { $group: { _id: '$supplier', due: { $sum: '$outstanding' } } },
  ]);
  const bySupplier = new Map(balances.map(balance => [String(balance._id), balance.due]));
  res.json({ suppliers: visible.map(supplier => ({ ...supplier, outstanding: bySupplier.get(String(supplier._id)) || 0 })),
    next: suppliers[30] ? suppliers[29]._id : null });
}));
function supplierInfo(input) {
  const { name, phone = '', email = '', gstin = '', address = '', active = true } = input;
  if (!text(name, 150) || !text(phone, 30, false) || !text(email, 200, false) || !gstValid(gstin) ||
      !text(address, 500, false) || typeof active !== 'boolean') return null;
  return { name: name.trim(), phone: phone.trim(), email: email.trim(), gstin, address: address.trim(), active };
}
router.post('/suppliers', wrap(async (req, res) => {
  const fields = supplierInfo(req.body);
  if (!fields) return fail(res, 400, 'Check the supplier contact and GST details.');
  res.status(201).json({ supplier: await Supplier.create(fields) });
}));
router.put('/suppliers/:id', wrap(async (req, res) => {
  if (!id(req.params.id)) return fail(res, 404, 'Supplier unavailable.');
  const fields = supplierInfo(req.body);
  if (!fields) return fail(res, 400, 'Check the supplier contact and GST details.');
  const supplier = await Supplier.findByIdAndUpdate(req.params.id, { $set: fields }, { returnDocument: 'after' });
  if (!supplier) return fail(res, 404, 'Supplier unavailable.');
  res.json({ supplier });
}));
router.get('/purchases', wrap(async (req, res) => {
  const { before, supplier } = req.query;
  if ((before && !id(before)) || (supplier && !id(supplier))) return fail(res, 400, 'Invalid purchase filter.');
  const purchases = await Purchase.find({ ...(before && { _id: { $lt: before } }), ...(supplier && { supplier }) })
    .sort({ _id: -1 }).limit(31).populate('supplier', 'name gstin').lean();
  res.json({ purchases: purchases.slice(0, 30), next: purchases[30] ? purchases[29]._id : null });
}));
router.post('/purchases', wrap(async (req, res) => {
  const { supplier, reference, day, description, subtotal, tax = 0 } = req.body;
  if (!id(supplier) || !text(reference, 120) || !validDay(day) || day > istDay(new Date()) ||
      !text(description, 1000) || !money(subtotal) || !subtotal || !money(tax) || tax > subtotal)
    return fail(res, 400, 'Check the supplier bill date, reference and amounts.');
  if (!await Supplier.exists({ _id: supplier, active: true })) return fail(res, 404, 'Active supplier unavailable.');
  const total = paise(subtotal) + paise(tax);
  try {
    const purchase = await Purchase.create({
      supplier, reference: reference.trim().toUpperCase(), day, description: description.trim(), subtotal: paise(subtotal),
      tax: paise(tax), total, outstanding: total, actor: employee(req),
    });
    res.status(201).json({ purchase });
  } catch (error) {
    if (error.code !== 11000) throw error;
    fail(res, 409, 'This supplier bill reference was already recorded.');
  }
}));
router.post('/purchases/:id/payments', wrap(async (req, res) => {
  const { key, rupees, method, reference } = req.body;
  if (!id(req.params.id)) return fail(res, 404, 'Purchase unavailable.');
  if (!keyValid(key) || !money(rupees) || !rupees || !methods.includes(method) || !text(reference, 120))
    return fail(res, 400, 'Check the payment amount, method and reference.');
  const amount = paise(rupees);
  const payment = { key, amount, method, reference: reference.trim(), actor: employee(req), recordedAt: new Date() };
  const target = { _id: req.params.id, outstanding: { $gte: amount }, 'payments.key': { $ne: key }, 'payments.199': { $exists: false } };
  const purchase = await Purchase.findOneAndUpdate(target, { $inc: { outstanding: -amount }, $push: { payments: payment } }, { returnDocument: 'after' });
  if (purchase) return res.json({ purchase });
  const saved = await Purchase.findById(req.params.id);
  if (!saved) return fail(res, 404, 'Purchase unavailable.');
  const earlier = saved.payments.find(row => row.key === key);
  if (earlier?.amount === amount && earlier.method === method && earlier.reference === payment.reference)
    return res.json({ purchase: saved });
  fail(res, 409, 'The payment exceeds the balance, duplicates a reference, or reaches the payment limit.');
}));
router.post('/expenses', wrap(async (req, res) => {
  const { key, kind, description, reference, rupees, method } = req.body;
  if (!keyValid(key) || !['rent', 'utilities', 'payroll', 'transport', 'operations', 'other'].includes(kind) ||
      !text(description, 500) || !text(reference, 120) || !money(rupees) || !rupees || !methods.includes(method))
    return fail(res, 400, 'Check the expense category, description, amount and payment method.');
  try {
    const expense = await Expense.create({
      key, kind, description: description.trim(), reference: reference.trim(), amount: paise(rupees),
      method, actor: employee(req), recordedAt: new Date(),
    });
    res.status(201).json({ expense });
  } catch (error) {
    if (error.code !== 11000) throw error;
    fail(res, 409, 'That expense was already recorded.');
  }
}));
router.get('/expenses', wrap(async (req, res) => {
  if (req.query.before && !id(req.query.before)) return fail(res, 400, 'Invalid page cursor.');
  const results = await Expense.find(req.query.before ? { _id: { $lt: req.query.before } } : {})
    .sort({ _id: -1 }).limit(31).lean();
  res.json({ expenses: results.slice(0, 30), next: results[30] ? results[29]._id : null });
}));
router.get('/reports', wrap(async (req, res) => {
  const { from, through, group = 'day', format } = req.query;
  if (!validDay(from) || !validDay(through) || from > through || +new Date(through) - +new Date(from) > 366 * 86400000 ||
      !['day', 'month', 'year'].includes(group)) return fail(res, 400, 'Choose a report range of at most one year.');
  const output = await report({ from, through, group });
  if (format !== 'csv') return res.json(output);
  const cols = ['period', 'source', 'method', 'receipts', 'refunds', 'discounts', 'outgoings', 'net'];
  const header = ['Period', 'Source', 'Method', 'Receipts (paise)', 'Refunds (paise)', 'Discounts (paise)', 'Outgoings (paise)', 'Net (paise)'];
  const rows = output.rows.map(row => cols.map(column => row[column]).join(','));
  res.attachment('nursery-cash-report-' + from + '.csv').type('csv').send([header.join(','), ...rows].join('\r\n'));
}));

module.exports = router;
