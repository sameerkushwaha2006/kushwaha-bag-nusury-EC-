const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const mongoose = require('mongoose');
const { deliveryQuote } = require('../utils/delivery');
const Product = require('../models/Product');
const Order = require('../models/Order');
const products = require('../controllers/productController');
const orders = require('../controllers/orderController');

async function invoke(handler, request) {
  let status = 200;
  let body;
  await handler(request, {
    status(code) { status = code; return this; },
    json(payload) { body = payload; }
  }, error => { throw error; });
  return { status, body };
}

test('delivery quote enforces configured PIN codes and applies the allowed area fee', () => {
  process.env.DELIVERY_PINCODES = '233001, 221001';
  process.env.DELIVERY_PINCODE_FEES = '233001:65';
  process.env.DELIVERY_SLOTS = 'Morning, Evening';
  assert.deepEqual(deliveryQuote('233001', 200), {
    serviceable: true, charge: 65, slots: ['Morning', 'Evening']
  });
  assert.equal(deliveryQuote('233001', 500).charge, 0);
  assert.equal(deliveryQuote('221001', 200).charge, 50);
  assert.equal(deliveryQuote('110001', 200).serviceable, false);
  assert.equal(deliveryQuote(['233001'], 200).serviceable, false);
});

test('stock adjustment updates the quantity and history together', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `nursery_test_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });
  const plant = await Product.create({ name: 'Money plant', stock: 1, stockThreshold: 0, category: 'indoor', price: 75 });
  const params = { id: plant.id };
  const staff = { name: 'Nursery staff' };
  assert.equal((await invoke(products.addStockMovement, {
    params, staff, body: { delta: -2, reason: 'died', batch: 'B-1' }
  })).status, 409);
  assert.equal((await invoke(products.addStockMovement, {
    params, staff, body: { delta: 5, reason: 'received', batch: 'B-1', supplier: 'Nursery A' }
  })).status, 201);
  assert.equal((await invoke(products.addStockMovement, {
    params, staff, body: { delta: -2, reason: 'damaged', batch: 'B-1' }
  })).status, 201);
  const { body: { product } } = await invoke(products.getStockMovements, { params });
  assert.equal(product.stock, 4);
  assert.deepEqual(product.stockMovements.map(item => item.delta), [5, -2]);
  assert.equal((await Product.findById(plant.id).lean()).stockMovements, undefined);

  const customer = new mongoose.Types.ObjectId();
  const order = await Order.create({ customer, phone: '1234567890', subtotal: 75, totalAmount: 125, orderStatus: 'delivered' });
  const request = { params: { id: order.id }, customer: { _id: customer }, body: { reason: 'Damaged pot' } };
  assert.equal((await invoke(orders.requestReturn, { ...request, customer: { _id: new mongoose.Types.ObjectId() } })).status, 409);
  assert.equal((await invoke(orders.requestReturn, request)).status, 201);
  assert.equal((await invoke(orders.requestReturn, request)).status, 409);
  assert.equal((await invoke(orders.reviewReturn, { ...request, body: { status: 'refunded', refundReference: 'ABC' } })).status, 409);
  assert.equal((await invoke(orders.reviewReturn, { ...request, body: { status: 'approved' } })).status, 200);
  const refund = await invoke(orders.reviewReturn, { ...request, body: { status: 'refunded', refundReference: 'ABC' } });
  assert.equal(refund.body.order.returnRequest.status, 'refunded');
});
