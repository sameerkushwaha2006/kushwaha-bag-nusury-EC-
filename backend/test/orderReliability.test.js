const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { Coupon, Notification } = require('../models/Others');
const { processOrderEmails } = require('../utils/orderEmails');
const { placeOrder, cancelOrder, updateOrderStatus } = require('../controllers/orderController');

async function invoke(handler, request) {
  let status = 200;
  let body;
  await handler(request, {
    status(code) { status = code; return this; },
    json(payload) { body = payload; }
  });
  return { status, body };
}

test('concurrent checkouts and cancellations cannot deduct or restore the same stock twice', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `order_reliability_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });

  const customer = await Customer.create({
    name: 'Test customer', phone: '9876543210', email: 'orders@example.test', password: 'only-for-testing'
  });
  const product = await Product.create({ name: 'Snake plant', category: 'indoor', stock: 1, stockThreshold: 0, price: 150 });
  const orderRequest = {
    customer, body: { phone: customer.phone, items: [{ product: product.id, quantity: 1 }], deliveryAddress: { pincode: '233001' } }
  };
  const [first, second] = await Promise.all([invoke(placeOrder, orderRequest), invoke(placeOrder, orderRequest)]);
  assert.deepEqual([first.status, second.status].sort(), [201, 409]);
  const order = (first.status === 201 ? first : second).body.order;
  assert.equal(order.toJSON().confirmationEmail, undefined);
  assert.equal((await Product.findById(product.id)).stock, 0);
  assert.equal(await Order.countDocuments(), 1);

  // A provider failure keeps the job durable and sets a future retry time.
  let attempts = 0;
  let deliverySends = 0;
  const senders = {
    confirmationEmail: async (record, email) => {
      assert.equal(String(record._id), order.id);
      assert.equal(email, customer.email);
      attempts += 1;
      if (attempts === 1) throw new Error('Temporary provider outage');
    },
    deliveryEmail: async () => { deliverySends += 1; }
  };
  await processOrderEmails(senders);
  const pending = await Order.findById(order.id).select('+confirmationEmail');
  assert.equal(pending.confirmationEmail.attempts, 1);
  assert.equal(pending.confirmationEmail.sentAt, undefined);
  assert.ok(pending.confirmationEmail.nextAttemptAt > new Date());

  await Order.updateOne({ _id: order.id }, { 'confirmationEmail.nextAttemptAt': new Date(0) });
  await Promise.all([processOrderEmails(senders), processOrderEmails(senders)]);
  const sent = await Order.findById(order.id).select('+confirmationEmail');
  assert.equal(attempts, 2);
  assert.ok(sent.confirmationEmail.sentAt);
  assert.equal(sent.confirmationEmail.nextAttemptAt, undefined);

  const cancel = { customer, params: { id: order.id }, body: {} };
  const cancellations = await Promise.all([invoke(cancelOrder, cancel), invoke(cancelOrder, cancel)]);
  assert.equal(cancellations.filter(result => result.status === 200).length, 1);
  assert.equal((await Product.findById(product.id)).stock, 1);

  const replayable = { ...orderRequest, headers: { 'idempotency-key': randomUUID() } };
  const replacement = await invoke(placeOrder, replayable);
  assert.equal(replacement.status, 201);
  const replacementId = replacement.body.order.id;
  const replay = await invoke(placeOrder, replayable);
  assert.equal(replay.status, 200);
  assert.equal(replay.body.order.id, replacementId);
  assert.equal(replay.body.order.toJSON().checkoutFingerprint, undefined);
  assert.equal(await Order.countDocuments(), 2);
  assert.equal((await invoke(placeOrder, { ...replayable, body: { ...replayable.body, notes: 'changed' } })).status, 409);
  assert.equal((await Product.findById(product.id)).stock, 0);
  // Only the delivery sender is expected in this pass.
  await Order.updateOne({ _id: replacementId }, { $unset: { confirmationEmail: 1 } });
  const delivery = { params: { id: replacementId }, staff: { name: 'Nursery team' }, body: { status: 'delivered' } };
  assert.equal((await invoke(updateOrderStatus, delivery)).status, 200);
  assert.equal((await invoke(updateOrderStatus, delivery)).status, 200);
  await processOrderEmails(senders);
  assert.equal(deliverySends, 1);

  const topology = await mongoose.connection.db.command({ hello: 1 });
  if (topology.setName) {
    await Product.updateOne({ _id: product.id }, { $set: { stock: 1 } });
    const coupon = await Coupon.create({ code: 'FAILTEST', discountType: 'fixed', discountValue: 10 });
    const save = t.mock.method(Notification.prototype, 'save', async () => { throw new Error('Simulated notification failure'); });
    try {
      const failed = await invoke(placeOrder, { ...orderRequest, body: { ...orderRequest.body, couponCode: coupon.code } });
      assert.equal(failed.status, 500);
      assert.equal(await Order.countDocuments(), 2);
      assert.equal((await Product.findById(product.id)).stock, 1);
      assert.equal((await Coupon.findById(coupon.id)).usedCount, 0);
    } finally {
      save.mock.restore();
    }
  }
});
