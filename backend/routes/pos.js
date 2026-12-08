const express = require('express');
const mongoose = require('mongoose');
const { createHash } = require('node:crypto');
const Product = require('../models/Product');
const PosSale = require('../models/PosSale');
const PosDay = require('../models/PosDay');
const { cartLines } = require('../services/checkout');
const { isRupeeAmount } = require('../utils/money');
const { moveStock } = require('../services/stockLedger');
const { checkStockAlerts } = require('../utils/stockChecker');

const router = express.Router();
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get('/products', wrap(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : '';
  const query = { isActive: true, stock: { $gt: 0 } };
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: pattern }, { nameHindi: pattern }, { sku: search.toUpperCase() }];
  }
  const products = await Product.find(query).select('name sku variantLabel stockUnit stock price discountPrice').sort({ name: 1 }).limit(30);
  res.json({ success: true, products });
}));

router.get('/', wrap(async (_req, res) => {
  const sales = await PosSale.find().sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, sales });
}));

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });

router.get('/closing', wrap(async (_req, res) => {
  const day = dayFormat.format(new Date());
  const record = await PosDay.findById(day).lean();
  res.json({ success: true, day, records: record || { sales: 0, cashPaise: 0, upiPaise: 0 } });
}));

router.post('/closing', wrap(async (req, res) => {
  const { countedCash, note = '' } = req.body || {};
  if (!isRupeeAmount(countedCash) || typeof note !== 'string' || note.length > 500)
    return fail(res, 400, 'Enter the counted POS cash and a valid note');
  const day = dayFormat.format(new Date());
  const cash = Math.round(countedCash * 100);
  const actor = (req.owner || req.manager)._id;
  if (!await PosDay.exists({ _id: day, sales: { $gt: 0 } }))
    return fail(res, 409, 'Record a sale before closing the day');
  const record = await PosDay.findOneAndUpdate({ _id: day, closedAt: null }, [{ $set: {
    closedAt: new Date(), closedBy: actor, countedCashPaise: cash, note: { $literal: note.trim() },
    differencePaise: { $subtract: [cash, '$cashPaise'] },
  } }], { new: true });
  if (!record) return fail(res, 409, 'POS already closed for this date');
  res.json({ success: true, day, records: record });
}));

router.post('/', wrap(async (req, res) => {
  const { items, tender, reference: rawReference, discount = 0 } = req.body || {};
  const actor = (req.owner || req.manager)._id;
  const key = req.get('Idempotency-Key');
  if (!key || !/^[a-zA-Z0-9_-]{8,100}$/.test(key)) return fail(res, 400, 'Invalid checkout key');
  if (!['cash', 'offline_upi'].includes(tender) || !isRupeeAmount(discount)) return fail(res, 400, 'Invalid tender or discount');
  if (discount > 0 && req.manager?.permissions && !req.manager.permissions.pricing)
    return fail(res, 403, 'Pricing permission required for discounts');
  if (tender === 'offline_upi' && (typeof rawReference !== 'string' || !/^[A-Z0-9-]{6,64}$/i.test(rawReference.trim())))
    return fail(res, 400, 'Enter the UPI transaction reference');
  const reference = tender === 'offline_upi' ? rawReference.trim().toUpperCase() : undefined;
  const lines = cartLines(items);
  const discountPaise = Math.round(discount * 100);
  const fingerprint = createHash('sha256').update(JSON.stringify([lines, tender, reference, discountPaise])).digest('hex');
  const saleId = new mongoose.Types.ObjectId();
  const day = dayFormat.format(new Date());

  async function previous(session = null) {
    return PosSale.findOne({ actor, idempotencyKey: key }).select('+fingerprint').session(session);
  }
  function respondExisting(existing) {
    if (existing.fingerprint !== fingerprint) return fail(res, 409, 'Checkout key was used for different sale details');
    return res.json({ success: true, sale: existing });
  }

  try {
    const existing = await previous();
    if (existing) return respondExisting(existing);
    try { await PosDay.updateOne({ _id: day }, { $setOnInsert: { _id: day } }, { upsert: true }); }
    catch (error) { if (error.code !== 11000) throw error; }
    const { sale, replay } = await mongoose.connection.transaction(async session => {
      const existing = await previous(session);
      if (existing) return { sale: existing, replay: true };
      const saleLines = [];
      let subtotalPaise = 0;
      for (const [id, quantity] of lines) {
        const product = await moveStock(session, id, -quantity, { kind: 'pos_sale', order: saleId, actor });
        const unitPrice = Math.round((product.discountPrice > 0 ? product.discountPrice : product.price) * 100);
        subtotalPaise += unitPrice * quantity;
        if (!Number.isSafeInteger(subtotalPaise) || unitPrice < 0)
          throw Object.assign(new Error('Invalid item price'), { status: 400 });
        saleLines.push({ product: id, quantity, name: product.variantLabel ? `${product.name} · ${product.variantLabel}` : product.name,
          sku: product.sku, stockUnit: product.stockUnit, pricePaise: unitPrice });
      }
      if (discountPaise > subtotalPaise) throw Object.assign(new Error('Discount exceeds subtotal'), { status: 400 });
      const totalPaise = subtotalPaise - discountPaise;
      const summary = await PosDay.updateOne({ _id: day, closedAt: null }, {
        $inc: { sales: 1, [tender === 'cash' ? 'cashPaise' : 'upiPaise']: totalPaise },
      }, { session });
      if (!summary.matchedCount) throw Object.assign(new Error('POS is closed for this date'), { status: 409 });
      const sale = new PosSale({ _id: saleId, day, lines: saleLines, subtotalPaise, discountPaise,
        totalPaise, tender, reference, actor, idempotencyKey: key, fingerprint });
      await sale.save({ session });
      return { sale, replay: false };
    });
    if (replay) return respondExisting(sale);
    void checkStockAlerts();
    res.status(201).json({ success: true, sale });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await previous();
      if (existing) return respondExisting(existing);
      return fail(res, 409, 'This UPI reference already belongs to a sale');
    }
    if (err.status) return fail(res, err.status, err.message);
    throw err;
  }
}));

module.exports = router;
