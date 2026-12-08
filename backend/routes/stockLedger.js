const mongoose = require('mongoose');
const router = require('express').Router();
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const StockBatch = require('../models/StockBatch');
const { noExpiry, today } = require('../services/stockBatches');
const { moveStock } = require('../services/stockLedger');
const { checkStockAlerts } = require('../utils/stockChecker');

const reasons = ['received', 'damaged', 'dead', 'expired', 'count_adjustment', 'return'];
const fail = (res, status, message) => res.status(status).json({ success: false, message });

router.get('/products', async (req, res, next) => {
  try {
    const query = { archivedAt: null };
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : '';
    if (search) {
      const literal = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: literal }, { nameHindi: literal }, { sku: search.toUpperCase() }];
    }
    const products = await Product.find(query).select('name sku variantLabel stockUnit stock batchTracked').sort({ name: 1 }).limit(30);
    res.json({ success: true, products });
  } catch (err) { next(err); }
});

router.get('/:product/batches', async (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.product)) return fail(res, 404, 'Product unavailable');
  try {
    const lots = await StockBatch.find({ product: req.params.product }).sort({ expiresOn: 1, code: 1 }).limit(200).lean();
    const date = today();
    const batches = lots.map(item => ({
      ...item, expired: item.expiresOn < date, expiresOn: item.expiresOn === noExpiry ? null : item.expiresOn,
    }));
    res.json({ success: true, batches });
  } catch (err) { next(err); }
});

router.get('/:product', async (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.product)) return fail(res, 404, 'Product unavailable');
  try {
    const movements = await StockMovement.find({ product: req.params.product }).sort({ createdAt: -1, _id: -1 }).limit(100);
    res.json({ success: true, movements });
  } catch (err) { next(err); }
});

router.post('/:product', async (req, res, next) => {
  const product = req.params.product;
  const { kind, quantity, expectedStock, batchCode, expiresOn, expectedBatchStock, note = '' } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(product) || !reasons.includes(kind) ||
      !Number.isSafeInteger(quantity) || quantity < 0 || (kind !== 'count_adjustment' && quantity === 0) ||
      !Number.isSafeInteger(expectedStock) || expectedStock < 0 || typeof note !== 'string' || note.length > 500)
    return fail(res, 400, 'Invalid stock count or reason');
  const code = typeof batchCode === 'string' ? batchCode.trim().toUpperCase() : undefined;
  if (batchCode !== undefined && (!code || !/^[A-Z0-9][A-Z0-9_.-]{0,63}$/.test(code) ||
      !Number.isSafeInteger(expectedBatchStock) || expectedBatchStock < 0))
    return fail(res, 400, 'Check the batch code and balance');
  if (expiresOn) {
    const date = typeof expiresOn === 'string' ? new Date(expiresOn + 'T00:00:00Z') : null;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== expiresOn || !code)
      return fail(res, 400, 'Use a valid batch expiry date');
  }
  const countedAgainst = code ? expectedBatchStock : expectedStock;
  const delta = kind === 'count_adjustment' ? quantity - countedAgainst : ['damaged', 'dead', 'expired'].includes(kind) ? -quantity : quantity;
  if (!delta) return fail(res, 400, 'The counted quantity matches the balance');
  try {
    const actor = (req.owner || req.manager)._id;
    const before = await mongoose.connection.transaction(session => moveStock(session, product, delta,
      { kind, actor, note: note.trim(), batchCode: code, expiresOn, expectedBatchStock }, expectedStock));
    void checkStockAlerts();
    res.status(201).json({ success: true, stock: before.product.stock + delta });
  } catch (err) {
    if (err.status === 409) return fail(res, 409, 'Stock changed or the reduction exceeds available units. Refresh the count.');
    if (err.status === 400) return fail(res, 400, err.message);
    next(err);
  }
});

module.exports = router;
