const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { checkout } = require('../services/checkout');

test('POS and customer checkout compete for one balance and journal only committed movements', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const database = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + database + '?replicaSet=nurseryTest');
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const Owner = require('../models/Owner');
  const Product = require('../models/Product');
  const PosSale = require('../models/PosSale');
  const Customer = require('../models/Customer');
  const Order = require('../models/Order');
  const StockMovement = require('../models/StockMovement');
  await Promise.all([Product, PosSale, Order, StockMovement].map(model => model.init()));
  const password = 'fixture-only';
  const owner = await Owner.create({ name: 'Owner', email: 'owner@example.invalid', password });
  const customer = await Customer.create({ name: 'Shopper', phone: '0000000000', password });
  const ownerToken = jwt.sign({ role: 'owner', version: 0, id: owner.id }, process.env.JWT_SECRET);
  const shopperToken = jwt.sign({ role: 'customer', version: 0, id: customer.id }, process.env.JWT_SECRET);
  const sale = (body, key, token = ownerToken) => fetch(`http://127.0.0.1:${server.address().port}/api/owner/pos`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
  const product = await Product.create({ name: 'Last pot', category: 'indoor', stock: 1, price: 90 });
  const items = [{ product: product.id, quantity: 1 }];
  const ticket = { items, tender: 'cash' };
  assert.equal((await sale(ticket, 'shopper_blocked', shopperToken)).status, 403);
  const [counter, online] = await Promise.allSettled([
    sale(ticket, 'counter_test'),
    checkout(customer, { items, phone: customer.phone, deliveryAddress: { city: 'Fixture', street: 'Street', pincode: '233001' } }, 'online_test'),
  ]);
  assert.equal(counter.status, 'fulfilled');
  assert.equal(Number(counter.value.status === 201) + Number(online.status === 'fulfilled'), 1);
  assert.equal((await Product.findById(product.id)).stock, 0);
  const movements = await StockMovement.find({ product: product._id });
  assert.equal(movements.length, 1);
  assert.equal(movements[0].delta, -1);
  assert.equal(movements[0].before, 1);
  assert.equal(movements[0].after, 0);
  const extra = await Product.create({ name: 'Extra pot', category: 'indoor', stock: 2, price: 75 });
  const upi = { items: [{ product: extra.id, quantity: 1 }], tender: 'offline_upi', reference: 'QA-UPI-111111', discount: 4.25 };
  const first = await sale(upi, 'upi_first');
  assert.equal(first.status, 201);
  assert.equal((await first.json()).sale.totalPaise, 7075);
  assert.equal((await sale(upi, 'upi_first')).status, 200);
  assert.equal((await sale(upi, 'upi_duplicate')).status, 409);
  assert.equal((await Product.findById(extra.id)).stock, 1);
  assert.equal(await StockMovement.countDocuments({ product: extra.id }), 1);
  const writeStock = body => fetch(`http://127.0.0.1:${server.address().port}/api/owner/inventory/${extra.id}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ownerToken },
    body: JSON.stringify(body),
  });
  const receipt = { kind: 'received', quantity: 5, expectedStock: 1, note: 'Supplier delivery' };
  assert.equal((await writeStock(receipt)).status, 201);
  assert.equal((await writeStock(receipt)).status, 409);
  assert.equal((await writeStock({ kind: 'dead', quantity: 2, expectedStock: 6 })).status, 201);
  assert.equal((await Product.findById(extra.id)).stock, 4);
  assert.equal(await StockMovement.countDocuments({ product: extra.id }), 3);
  const bulk = await Product.create({ name: 'Loose compost', category: 'outdoor', stock: 1000, stockUnit: 'g', price: 199 });
  await assert.rejects(checkout(customer, {
    items: [{ product: bulk.id, quantity: 1 }], phone: customer.phone,
    deliveryAddress: { city: 'Fixture', street: 'Street', pincode: '233001' },
  }, 'weighted_online'), { status: 409 });
  const weighed = await sale({ items: [{ product: bulk.id, quantity: 275 }], tender: 'cash' }, 'weighted_counter');
  assert.equal(weighed.status, 201);
  const weighedSale = (await weighed.json()).sale;
  assert.equal(weighedSale.totalPaise, 5473);
  assert.equal(weighedSale.lines[0].stockUnit, 'g');
  assert.equal((await Product.findById(bulk.id)).stock, 725);
  const returnUrl = `http://127.0.0.1:${server.address().port}/api/owner/pos/${weighedSale._id}/return`;
  const refund = () => fetch(returnUrl, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ownerToken },
    body: JSON.stringify({ note: 'Returned unopened', restock: true }),
  });
  assert.equal((await refund()).status, 200);
  assert.equal((await refund()).status, 200);
  assert.equal((await Product.findById(bulk.id)).stock, 1000);
  assert.equal(await StockMovement.countDocuments({ product: bulk.id, kind: 'pos_return' }), 1);
  const tracked = await Product.create({ name: 'Tracked fertilizer', category: 'outdoor', stock: 0, batchTracked: true, price: 60 });
  const inventory = `http://127.0.0.1:${server.address().port}/api/owner/inventory/${tracked.id}`;
  const receive = (batchCode, expiresOn, quantity, expectedStock) => fetch(inventory, {
    method: 'POST', headers: { Authorization: 'Bearer ' + ownerToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'received', batchCode, expiresOn, expectedBatchStock: 0, quantity, expectedStock }),
  });
  assert.equal((await receive('STALE', '2000-01-01', 4, 0)).status, 201);
  assert.equal((await receive('SOON', '2098-01-01', 2, 4)).status, 201);
  assert.equal((await receive('LATER', '2099-01-01', 3, 6)).status, 201);
  const publicProduct = await fetch(`http://127.0.0.1:${server.address().port}/api/products/${tracked.id}`);
  assert.equal((await publicProduct.json()).product.stock, 5);
  const stockOrder = quantity => ({
    items: [{ product: tracked.id, quantity }], phone: customer.phone,
    deliveryAddress: { city: 'Fixture', street: 'Street', pincode: '233001' },
  });
  await assert.rejects(checkout(customer, stockOrder(6), 'too_many_lots'), { status: 409 });
  const { order: batchOrder } = await checkout(customer, stockOrder(3), 'first_expiry');
  assert.deepEqual(batchOrder.items[0].batches.map(batch => batch.quantity), [2, 1]);
  const StockBatch = require('../models/StockBatch');
  const balances = async () => Object.fromEntries((await StockBatch.find({ product: tracked.id })).map(lot => [lot.code, lot.stock]));
  assert.deepEqual(await balances(), { STALE: 4, SOON: 0, LATER: 2 });
  await require('../services/orderLifecycle').transitionOrder(batchOrder.id, 'cancelled', 'fixture', '', customer.id);
  assert.deepEqual(await balances(), { STALE: 4, SOON: 2, LATER: 3 });
  const promotion = await require('../models/Others').Coupon.create({ code: 'POS-QA', discountType: 'fixed',
    discountValue: 7, products: [extra._id] });
  const promoted = await sale({ items: [{ product: extra.id, quantity: 1 }], tender: 'cash', couponCode: promotion.code }, 'counter_promo');
  assert.equal(promoted.status, 201);
  assert.equal((await promoted.json()).sale.discountPaise, 700);
  assert.equal((await require('../models/Others').Coupon.findById(promotion)).usedCount, 1);
  const closingPath = `http://127.0.0.1:${server.address().port}/api/owner/pos/closing`;
  const adminHeaders = { Authorization: 'Bearer ' + ownerToken, 'Content-Type': 'application/json' };
  const summary = (await (await fetch(closingPath, { headers: adminHeaders })).json()).records;
  assert.equal(summary.upiPaise, 7075);
  const closing = await fetch(closingPath, { method: 'POST', headers: adminHeaders,
    body: JSON.stringify({ countedCash: summary.cashPaise / 100 + 10, note: 'Closing count' }) });
  assert.equal(closing.status, 200);
  assert.equal((await closing.json()).records.differencePaise, 1000);
  const denied = await sale({ items: [{ product: extra.id, quantity: 1 }], tender: 'cash' }, 'closed_counter');
  assert.equal(denied.status, 409);
  assert.equal((await Product.findById(extra.id)).stock, 3);
  assert.equal(await StockMovement.countDocuments({ product: extra.id }), 4);
});
