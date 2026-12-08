const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const PosSale = require('../models/PosSale');
const Product = require('../models/Product');
const { withSaleableStock } = require('../services/stockBatches');
const { currentWeek, weekMs, forecast } = require('../services/demandForecast');

const router = express.Router();

function weeklySales(model, ids, start, end) {
  const online = model === Order;
  const date = online ? '$deliveredAt' : '$createdAt';
  const lines = online ? '$items' : '$lines';
  const product = lines + '.product';
  const bounds = { $gte: start, $lt: end };
  const filter = online
    ? { orderStatus: 'delivered', paymentMethod: { $ne: 'razorpay_test' }, paymentStatus: { $ne: 'refunded' }, deliveredAt: bounds }
    : { returnedAt: null, createdAt: bounds };
  return model.aggregate([
    { $match: { ...filter, [product.slice(1)]: { $in: ids } } },
    { $unwind: lines },
    { $match: { [product.slice(1)]: { $in: ids }, [lines.slice(1) + '.quantity']: { $gt: 0 } } },
    { $group: {
      _id: { product, week: { $dateTrunc: { date, unit: 'week', startOfWeek: 'monday', timezone: 'Asia/Kolkata' } } },
      units: { $sum: lines + '.quantity' },
    } },
  ]).option({ maxTimeMS: 10000 });
}

router.get('/', async (req, res, next) => {
  try {
    const { before, leadDays = '14' } = req.query;
    if ((before && (typeof before !== 'string' || !mongoose.isObjectIdOrHexString(before))) ||
        !['7', '14', '21', '28'].includes(leadDays))
      return res.status(400).json({ message: 'Select a supported lead time and page cursor.' });

    const records = await Product.find({ isActive: true, ...(before && { _id: { $lt: before } }) })
      .sort({ _id: -1 }).limit(31).select('name sku stock stockUnit stockThreshold batchTracked createdAt');
    const products = records.slice(0, 30);
    const ids = products.map(product => product._id);
    const end = currentWeek();
    const start = new Date(+end - 16 * weekMs);
    const [stock, orders, counter] = await Promise.all([
      withSaleableStock(products), weeklySales(Order, ids, start, end), weeklySales(PosSale, ids, start, end),
    ]);

    const byProduct = new Map(ids.map(id => [String(id), Array.from({ length: 16 }, () => ({ online: 0, counter: 0 }))]));
    for (const [source, sales] of [['online', orders], ['counter', counter]]) {
      for (const row of sales) {
        const index = Math.floor((+row._id.week - +start) / weekMs);
        byProduct.get(String(row._id.product))[index][source] = row.units;
      }
    }

    const items = stock.map(product => {
      const bins = byProduct.get(String(product._id));
      const beginning = product.createdAt ? Math.max(0, Math.ceil((+product.createdAt - +start) / weekMs)) : 16;
      const trend = bins.slice(beginning).map((week, offset) => ({
        from: new Date(+start + (beginning + offset) * weekMs).toISOString(),
        counter: week.counter, online: week.online,
      }));
      const values = trend.map(week => week.counter + week.online);
      return {
        _id: product._id, name: product.name, sku: product.sku, unit: product.stockUnit || 'piece',
        available: product.stock, belowThreshold: product.stock <= (product.stockThreshold ?? 0), trend,
        forecast: forecast(values, Number(leadDays), product.stock),
      };
    });
    res.json({ items, leadDays: Number(leadDays), next: records[30] ? records[29]._id : null });
  } catch (error) { next(error); }
});

module.exports = router;
