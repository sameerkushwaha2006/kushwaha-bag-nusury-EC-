const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { consumeBatches, restoreBatches, adjustBatch } = require('./stockBatches');

async function recordStock(session, product, before, after, entry) {
  if (before === after) return;
  await StockMovement.create([{
    product, before, after, delta: after - before, ...entry,
  }], { session });
}

async function moveStock(session, product, delta, entry, expectedStock) {
  if (!Number.isSafeInteger(delta) || delta === 0)
    throw Object.assign(new Error('Invalid stock movement quantity'), { status: 400 });
  const sale = entry.kind === 'online_sale' || entry.kind === 'pos_sale';
  const query = { _id: product };
  if (delta < 0) query.stock = { $gte: -delta };
  if (expectedStock !== undefined) {
    query.archivedAt = null;
    query.stock = delta < 0 ? { $eq: expectedStock, $gte: -delta } : expectedStock;
  }
  if (sale) query.isActive = true;
  if (entry.kind === 'online_sale') query.stockUnit = { $ne: 'g' };
  const increment = { stock: delta };
  if (sale || entry.kind === 'online_cancel' || entry.kind === 'pos_return') increment.sold = -delta;
  const current = await Product.findOneAndUpdate(query, { $inc: increment }, { session });
  if (!current) throw Object.assign(new Error('Insufficient stock or unavailable product'), { status: 409 });
  if (!Number.isSafeInteger(current.stock + delta))
    throw Object.assign(new Error('Stock balance requires count reconciliation'), { status: 409 });
  let batches;
  if (current.batchTracked) {
    if (sale) batches = await consumeBatches(current._id, -delta, session);
    else if (['online_cancel','pos_return'].includes(entry.kind)) batches = await restoreBatches(current._id, delta, entry.batches, session);
    else batches = await adjustBatch(current._id, delta, entry, session);
  } else if (entry.batchCode) {
    throw Object.assign(new Error('This product does not track batches'), { status: 400 });
  }
  const { batchCode, expiresOn, expectedBatchStock, ...movement } = entry;
  await recordStock(session, current._id, current.stock, current.stock + delta, { ...movement, batches });
  return { product: current, batches };
}

module.exports = { recordStock, moveStock };
