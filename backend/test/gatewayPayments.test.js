const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

test('sandbox checkout verifies signed captures, reconciles stale charges and processes full refunds once', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  delete process.env.RAZORPAY_SANDBOX_ENABLED;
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
  const Customer = require('../models/Customer');
  const Product = require('../models/Product');
  const Order = require('../models/Order');
  const GatewayPayment = require('../models/GatewayPayment');
  const { MaliBooking } = require('../models/MaliBooking');
  await GatewayPayment.init();
  const provider = require('../services/razorpaySandbox');
  const password = 'fixture-only';
  const [owner, customer, stranger, product] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Customer.create({ name: 'Customer', phone: '1111111111', password }),
    Customer.create({ name: 'Stranger', phone: '2222222222', password }),
    Product.create({ name: 'Planter', stock: 3, price: 299.90, category: 'indoor' }),
  ]);
  const shopperToken = jwt.sign({ id: customer.id, role: 'customer', version: 0 }, process.env.JWT_SECRET);
  const strangerToken = jwt.sign({ id: stranger.id, role: 'customer', version: 0 }, process.env.JWT_SECRET);
  const ownerToken = jwt.sign({ id: owner.id, role: 'owner', version: 0 }, process.env.JWT_SECRET);
  const host = 'http://127.0.0.1:' + server.address().port + '/api';
  async function api(path, token, method = 'GET', body, headers = {}) {
    const response = await fetch(host + path, {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: response.headers.get('content-type')?.includes('json') ? await response.json() : null };
  }

  const checkoutPayload = {
    items: [{ product: product.id, quantity: 1 }], phone: customer.phone,
    deliveryAddress: { city: 'Fixture', street: 'Test Lane', pincode: '233001' }, paymentMethod: 'razorpay_test',
  };
  const place = key => api('/orders', shopperToken, 'POST', checkoutPayload, { 'Idempotency-Key': key });
  assert.equal((await api('/customer/payments/config', shopperToken)).data.enabled, false);
  assert.equal((await place('fixture_checkout')).status, 503);
  assert.equal((await Product.findById(product.id)).stock, 3);

  process.env.RAZORPAY_SANDBOX_ENABLED = 'true';
  process.env.RAZORPAY_TEST_KEY_ID = 'rzp_test_Fixture';
  process.env.RAZORPAY_TEST_KEY_SECRET = randomUUID();
  process.env.RAZORPAY_WEBHOOK_SECRET = randomUUID();
  let nextOrder = 0;
  let refunds = 0;
  let lastRefund;
  t.mock.method(provider, 'request', async (path, options) => {
    if (path === '/orders') return { id: 'order_Fixture' + ++nextOrder, ...JSON.parse(options.body) };
    if (path.endsWith('/refund')) {
      refunds++;
      lastRefund = { id: 'rfnd_Fixture' + refunds, payment_id: path.split('/')[2], status: 'pending', ...JSON.parse(options.body) };
      return lastRefund;
    }
    throw new Error('Unexpected provider request ' + path);
  });
  assert.equal((await api('/customer/payments/config', shopperToken)).data.enabled, true);

  const placed = await place('fixture_checkout');
  assert.equal(placed.status, 201);
  const order = placed.data.order;
  assert.equal((await place('fixture_checkout')).status, 200);
  assert.equal((await Product.findById(product.id)).stock, 2);
  assert.equal((await api('/owner/orders/' + order._id + '/status', ownerToken, 'PUT', { status: 'confirmed' })).status, 409);
  const start = '/customer/payments/order/' + order._id + '/order';
  assert.equal((await api(start, strangerToken, 'POST')).status, 404);
  const checkout = (await api(start, shopperToken, 'POST')).data.checkout;
  assert.equal(checkout.amount, Math.round(order.totalAmount * 100));
  assert.equal((await api(start, shopperToken, 'POST')).data.checkout.orderId, checkout.orderId);
  assert.equal(nextOrder, 1);

  const capture = { id: 'pay_First', order_id: checkout.orderId, amount: checkout.amount, currency: 'INR', status: 'captured', captured: true };
  async function webhook(event, entity, valid = true) {
    const body = { event, payload: { [event.split('.')[0]]: { entity } } };
    const signature = createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(JSON.stringify(body)).digest('hex');
    return api('/webhooks/razorpay', '', 'POST', body, { 'X-Razorpay-Signature': valid ? signature : 'a'.repeat(64) });
  }
  assert.equal((await webhook('payment.captured', capture, false)).status, 401);
  assert.equal((await webhook('payment.captured', { ...capture, amount: capture.amount - 1 })).status, 409);
  assert.equal((await Order.findById(order._id)).paymentStatus, 'pending');
  const applied = await Promise.all([webhook('payment.captured', capture), webhook('payment.captured', capture)]);
  assert.deepEqual(applied.map(result => result.status), [200, 200]);
  assert.equal((await Order.findById(order._id)).paymentStatus, 'paid');
  assert.equal((await api('/customer/payments/' + checkout.id, shopperToken)).data.payment.state, 'paid');
  assert.equal((await api('/customer/payments/' + checkout.id, strangerToken)).status, 404);
  assert.equal((await api('/owner/orders/' + order._id + '/status', ownerToken, 'PUT', { status: 'confirmed' })).status, 200);
  const refund = '/owner/payments/' + checkout.id + '/refund';
  assert.equal((await api(refund, ownerToken, 'POST')).status, 409);
  assert.equal((await api('/orders/' + order._id + '/cancel', shopperToken, 'PUT', { reason: 'Test cancellation' })).status, 200);
  assert.equal((await api(refund, ownerToken, 'POST')).data.payment.refundStatus, 'pending');
  assert.equal((await api(refund, ownerToken, 'POST')).status, 200);
  assert.equal(refunds, 1);
  assert.equal((await webhook('refund.processed', { ...lastRefund, status: 'processed' })).status, 200);
  assert.equal((await Order.findById(order._id)).paymentStatus, 'refunded');

  const booking = await MaliBooking.create({
    customer: customer._id, service: { _id: new mongoose.Types.ObjectId(), name: 'Visit', duration: 30, travel: 0, advancePercent: 25 },
    location: 'Test Lane', contact: customer.phone, preferred: new Date(Date.now() + 3600000), status: 'accepted',
    quote: { start: new Date(Date.now() + 3600000), day: '2099-01-01', total: 40000, advance: 10000, revision: 'fixture' },
  });
  const deposit = '/customer/payments/booking/' + booking.id + '/advance';
  const first = (await api(deposit, shopperToken, 'POST')).data.checkout;
  await MaliBooking.updateOne({ _id: booking._id }, { $set: { 'quote.revision': 'updated' } });
  assert.equal((await webhook('payment.captured', { ...capture, id: 'pay_Stale', order_id: first.orderId, amount: first.amount })).status, 200);
  assert.equal((await api('/customer/payments/' + first.id, shopperToken)).data.payment.state, 'review');
  assert.equal((await MaliBooking.findById(booking._id)).payments.length, 0);
  const latest = (await api(deposit, shopperToken, 'POST')).data.checkout;
  await webhook('payment.captured', { ...capture, id: 'pay_Latest', order_id: latest.orderId, amount: latest.amount });
  assert.equal((await MaliBooking.findById(booking._id)).payments[0].amount, 10000);
});
