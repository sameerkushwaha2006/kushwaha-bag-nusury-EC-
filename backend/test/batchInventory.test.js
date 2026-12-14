const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const products = require('../controllers/productController');
const purchasing = require('../controllers/purchaseOrderController');
const orders = require('../controllers/orderController');

async function call(handler, request) {
  let status = 200;
  let body;
  await handler(request, {
    status(code) { status = code; return this; },
    json(payload) { body = payload; }
  }, error => { throw error; });
  return { status, body };
}

test('receipts, batch losses, FIFO checkout and cancellation stay reconciled', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `batch_inventory_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });

  const customer = await Customer.create({ name: 'Test customer', phone: '9876543210', password: 'only-for-testing' });
  const product = await Product.create({ name: 'Snake plant', category: 'indoor', price: 150, stock: 2, stockThreshold: 0 });
  const params = { id: product.id };
  const staff = { name: 'Nursery team' };
  const movement = body => call(products.addStockMovement, { params, staff, body });
  const balances = async () => {
    const { body } = await call(products.getStockMovements, { params });
    return {
      total: body.product.stock, untracked: body.product.untrackedStock,
      batches: body.product.stockBatches.map(batch => [batch.batch, batch.quantity])
    };
  };

  assert.equal((await movement({ delta: 3, reason: 'received', batch: 'EARLY' })).status, 201);
  const requestId = randomUUID();
  assert.equal((await call(purchasing.create, {
    params, staff, body: { requestId, supplier: 'Grower', quantity: 4, unitCostPaise: 4000 }
  })).status, 201);
  assert.equal((await call(purchasing.close, {
    params: { ...params, orderId: requestId }, staff, body: { status: 'received', batch: 'LATE' }
  })).status, 200);
  assert.deepEqual(await balances(), { total: 9, untracked: 2, batches: [['EARLY', 3], ['LATE', 4]] });

  assert.equal((await call(products.updateStock, { params, body: { stock: 6 } })).status, 409);
  assert.equal((await movement({ delta: -5, reason: 'damaged', batch: 'LATE' })).status, 409);
  assert.equal((await movement({ delta: -1, reason: 'damaged', batch: 'LATE' })).status, 201);
  assert.deepEqual(await balances(), { total: 8, untracked: 2, batches: [['EARLY', 3], ['LATE', 3]] });

  const checkoutRequest = {
    customer, body: { phone: customer.phone, items: [{ product: product.id, quantity: 6 }], deliveryAddress: { pincode: '233001' } }
  };
  const attempts = await Promise.all([call(orders.placeOrder, checkoutRequest), call(orders.placeOrder, checkoutRequest)]);
  assert.deepEqual(attempts.map(result => result.status).sort(), [201, 409]);
  const checkout = attempts.find(result => result.status === 201);
  const order = checkout.body.order;
  assert.deepEqual(await balances(), { total: 2, untracked: 0, batches: [['LATE', 2]] });

  const saved = await Order.findById(order.id).select('+items.batchAllocations');
  assert.deepEqual(saved.items[0].batchAllocations.map(batch => [batch.batch, batch.quantity]), [['EARLY', 3], ['LATE', 1]]);
  assert.equal(order.toJSON().items[0].batchAllocations, undefined);
  assert.equal((await Order.findById(order.id)).items[0].batchAllocations, undefined);
  assert.equal((await Product.findById(product.id)).stockBatches, undefined);

  const staffOrders = await call(orders.getAllOrders, { staff, query: {} });
  assert.equal(staffOrders.status, 200, JSON.stringify(staffOrders.body));
  assert.deepEqual(staffOrders.body.orders[0].items[0].batchAllocations.map(batch => batch.batch), ['EARLY', 'LATE']);

  const cancel = { customer, params: { id: order.id }, body: {} };
  assert.equal((await call(orders.cancelOrder, cancel)).status, 200);
  assert.equal((await call(orders.cancelOrder, cancel)).status, 400);
  assert.deepEqual(await balances(), { total: 8, untracked: 2, batches: [['EARLY', 3], ['LATE', 3]] });
});
