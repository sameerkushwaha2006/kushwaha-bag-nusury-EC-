const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');
const { checkout, cartLines, discountPaise } = require('../services/checkout');
const { transitionOrder } = require('../services/orderLifecycle');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { Coupon, Notification } = require('../models/Others');

test('invalid quantities are refused', () => {
  for (const quantity of [0, -1, 1.5, '2', Infinity])
    assert.throws(() => cartLines([{ product: new mongoose.Types.ObjectId().toString(), quantity }]));
});

test('coupon schedule, rounding and subtotal cap', () => {
  const coupon = { isActive: true, discountType: 'percentage', discountValue: 25, usageLimit: 5, usedCount: 0, minOrderAmount: 0 };
  assert.equal(discountPaise(coupon, 101), 25);
  assert.equal(discountPaise({ ...coupon, discountType: 'fixed', discountValue: 500 }, 1500), 1500);
  assert.throws(() => discountPaise({ ...coupon, validFrom: new Date(Date.now() + 60000) }, 101));
});

test('replica set checkout, redemption, retries and cancellation', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  const dbName = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + dbName + '?replicaSet=nurseryTest', { serverSelectionTimeoutMS: 3000 });
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  await Promise.all([Customer, Product, Order, Coupon, Notification].map(model => model.init()));
  const customer = await Customer.create({ name: 'Fixture', phone: '0000000000', password: randomUUID() });
  const p = await Product.create({ name: 'Fixture', category: 'indoor', price: 99, stock: 1 });
  const coupon = await Coupon.create({ code: 'TEST', discountType: 'fixed', discountValue: 10, usageLimit: 1 });
  const input = { items: [{ product: p.id, quantity: 1 }], phone: customer.phone, deliveryAddress: { street: 'fixture', city: 'fixture', pincode: '000000' }, couponCode: coupon.code };
  const results = await Promise.allSettled(['attempt_1', 'attempt_2'].map(key => checkout(customer, input, key)));
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  const winner = results.find(r => r.status === 'fulfilled').value.order;
  assert.equal(winner.totalAmount, 139);
  assert.equal((await Product.findById(p)).stock, 0);
  assert.equal((await Coupon.findById(coupon)).usedCount, 1);
  assert.equal((await checkout(customer, input, winner.checkoutKey)).created, false);
  assert.equal(await Order.countDocuments(), 1);
  await assert.rejects(transitionOrder(winner.id, 'cancelled', 'fixture', '', new mongoose.Types.ObjectId()), { status: 404 });
  await Promise.all([1, 2].map(() => transitionOrder(winner.id, 'cancelled', 'fixture', '', customer.id)));
  assert.equal((await Product.findById(p)).stock, 1);
  assert.equal((await Customer.findById(customer)).totalSpent, 0);
  await assert.rejects(checkout(customer, input, 'attempt_3'), { status: 400 });
  assert.equal((await Product.findById(p)).stock, 1);
  const { DeliverySettings } = require('../models/DeliverySettings');
  await DeliverySettings.create({ _id: 'store', pickupEnabled: true, pickupLocation: 'Test shop',
    deliveryFee: 35.25, freeDeliveryAt: null, pincodes: ['233001'] });
  const regular = { ...input, couponCode: '' };
  await assert.rejects(checkout(customer, regular, 'outside_zone'), { status: 400 });
  assert.equal((await Product.findById(p)).stock, 1);
  const withinZone = { ...regular, deliveryAddress: { ...regular.deliveryAddress, pincode: '233001' } };
  const delivery = (await checkout(customer, withinZone, 'within_zone')).order;
  assert.equal(delivery.totalAmount, 134.25);
  await transitionOrder(delivery.id, 'cancelled', 'fixture', '', customer.id);
  await Product.findByIdAndUpdate(p, { pickupOnly: true });
  await assert.rejects(checkout(customer, withinZone, 'pickup_only'), { status: 400 });
  const { order: pickup } = await checkout(customer, { ...withinZone, fulfillment: 'pickup' }, 'pickup_one');
  assert.equal(pickup.deliveryCharge, 0);
  assert.equal(pickup.pickupLocation, 'Test shop');
  assert.equal(pickup.deliveryAddress.street, undefined);
  await transitionOrder(pickup.id, 'confirmed', 'fixture');
  await transitionOrder(pickup.id, 'packing', 'fixture');
  await assert.rejects(transitionOrder(pickup.id, 'shipped', 'fixture'), { status: 409 });
  await transitionOrder(pickup.id, 'ready_for_pickup', 'fixture');
  const collected = await transitionOrder(pickup.id, 'delivered', 'fixture', '', undefined, true);
  assert.equal(collected.order.paymentStatus, 'paid');
  process.env.JWT_SECRET = randomUUID();
  const jwt = require('jsonwebtoken');
  const guest = await Customer.create({ name: 'Other shopper', phone: '0000000001', password: randomUUID() });
  const [included, excluded] = await Product.create([
    { name: 'Scoped test plant', category: 'indoor', price: 100, stock: 3 },
    { name: 'Other test plant', category: 'outdoor', price: 50, stock: 3 },
  ]);
  const offer = await Coupon.create({ code: 'SCOPE', discountType: 'percentage', discountValue: 25,
    products: [included._id], perCustomerLimit: 1 });
  const scopedCart = { ...withinZone, items: [{ product: included.id, quantity: 1 }, { product: excluded.id, quantity: 1 }], couponCode: offer.code };
  const scoped = await Promise.allSettled(['scope1', 'scope2'].map(key => checkout(customer, scopedCart, 'offer_' + key)));
  assert.equal(scoped.filter(result => result.status === 'fulfilled').length, 1);
  const scopedOrder = scoped.find(result => result.status === 'fulfilled').value.order;
  assert.equal(scopedOrder.discount, 25);
  assert.equal(scopedOrder.couponId.toString(), offer.id);
  assert.equal((await Coupon.findById(offer)).usedCount, 1);
  const shipping = await Coupon.create({ code: 'SHIPFIRST', discountType: 'free_delivery', discountValue: 0, firstOrderOnly: true });
  const guestCart = { ...scopedCart, phone: guest.phone, couponCode: shipping.code };
  await assert.rejects(checkout(customer, { ...guestCart, phone: customer.phone }, 'not_first_order'), { status: 400 });
  const free = (await checkout(guest, guestCart, 'first_shipment')).order;
  assert.equal(free.discount, 35.25);
  assert.equal(free.totalAmount, 150);
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const requestReturn = (id, account) => fetch(`http://127.0.0.1:${server.address().port}/api/orders/${id}/return-request`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' +
        jwt.sign({ role: 'customer', id: account.id, version: 0 }, process.env.JWT_SECRET) },
      body: JSON.stringify({ reason: 'Damaged after transport' }),
    });
    assert.equal((await requestReturn(pickup.id, guest)).status, 404);
    assert.equal((await requestReturn(delivery.id, customer)).status, 409);
    assert.equal((await requestReturn(pickup.id, customer)).status, 201);
    assert.equal((await requestReturn(pickup.id, customer)).status, 200);
    const returned = await Order.findById(pickup.id);
    assert.equal(returned.returnRequest.status, 'requested');
    assert.equal(returned.paymentStatus, 'paid');
  } finally { await new Promise(resolve => server.close(resolve)); }
});
