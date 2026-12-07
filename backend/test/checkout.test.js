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
});
