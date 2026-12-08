const StockBatch = require('../models/StockBatch');

const noExpiry = '9999-12-31';
const localDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
const today = () => localDate.format(new Date());
const reject = (message, status = 409) => { throw Object.assign(new Error(message), { status }); };

async function changeBatch(batch, delta, session) {
  const update = await StockBatch.updateOne({ _id: batch._id, stock: batch.stock }, { $inc: { stock: delta } }, { session });
  if (!update.matchedCount) reject('Batch balance changed. Refresh the count.');
  return { batch: batch._id, quantity: Math.abs(delta) };
}

async function consumeBatches(product, quantity, session) {
  const lots = await StockBatch.find({ product, stock: { $gt: 0 }, expiresOn: { $gte: today() } })
    .sort({ expiresOn: 1, _id: 1 }).session(session);
  const allocations = [];
  for (const lot of lots) {
    if (!quantity) break;
    const units = Math.min(lot.stock, quantity);
    allocations.push(await changeBatch(lot, -units, session));
    quantity -= units;
  }
  if (quantity) reject('Insufficient unexpired batch stock');
  return allocations;
}

async function restoreBatches(product, quantity, allocations, session) {
  if (!allocations?.length || allocations.reduce((sum, lot) => sum + lot.quantity, 0) !== quantity)
    reject('Original batch allocations are unavailable');
  for (const entry of allocations) {
    const result = await StockBatch.updateOne({ _id: entry.batch, product }, { $inc: { stock: entry.quantity } }, { session });
    if (!result.matchedCount) reject('Original stock batch is unavailable');
  }
  return allocations;
}

async function adjustBatch(product, delta, entry, session) {
  const { batchCode, expiresOn, expectedBatchStock } = entry;
  if (!batchCode) reject('Select a stock batch', 400);
  const batch = await StockBatch.findOne({ product, code: batchCode }).session(session);
  if (!batch && entry.kind === 'received' && expectedBatchStock === 0) {
    const created = new StockBatch({ product, code: batchCode, expiresOn: expiresOn || noExpiry, stock: delta });
    await created.save({ session });
    return [{ batch: created._id, quantity: delta }];
  }
  if (!batch || expectedBatchStock !== batch.stock || (expiresOn && expiresOn !== batch.expiresOn) || batch.stock + delta < 0)
    reject('Batch has changed, has a different expiry, or has insufficient stock');
  if (entry.kind === 'expired' && batch.expiresOn >= today()) reject('This batch has not expired', 400);
  return [await changeBatch(batch, delta, session)];
}

async function withSaleableStock(products) {
  const tracked = products.filter(product => product.batchTracked).map(product => product._id);
  if (!tracked.length) return products;
  const totals = await StockBatch.aggregate([
    { $match: { product: { $in: tracked }, expiresOn: { $gte: today() }, stock: { $gt: 0 } } },
    { $group: { _id: '$product', available: { $sum: '$stock' } } },
  ]);
  const available = new Map(totals.map(item => [item._id.toString(), item.available]));
  return products.map(product => product.batchTracked
    ? { ...product.toJSON(), stock: available.get(product.id) || 0 }
    : product);
}

module.exports = { consumeBatches, restoreBatches, adjustBatch, withSaleableStock, noExpiry, today };
