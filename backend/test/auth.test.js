const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { hashOtp, otpMatches } = require('../utils/otp');
process.env.JWT_SECRET = randomUUID();

test('only current, present OTP challenges verify', () => {
  const digest = hashOtp('123456');
  assert.ok(otpMatches(digest, new Date(Date.now() + 60000), '123456'));
  assert.equal(otpMatches(digest, new Date(0), '123456'), false);
  assert.equal(otpMatches(undefined, undefined, undefined), false);
  assert.equal(otpMatches(digest, new Date(Date.now() + 60000), '654321'), false);
});

test('HTTP registration, verification, login and employee permissions', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  const mail = require('../utils/emailService');
  let otp;
  t.mock.method(mail, 'sendOtpEmail', async (_email, code) => { otp = code; });
  t.mock.method(mail, 'sendWelcomeEmail', async () => {});
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const call = (path, body, token, method = body ? 'POST' : 'GET') => fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body && JSON.stringify(body)
  });
  const { consume } = require('../middleware/challengeLimits');
  const concurrent = await Promise.all(Array.from({ length: 12 }, () => consume('test', 'same-account', 3)));
  assert.equal(concurrent.filter(Boolean).length, 3);
  const data = { email: 'fixture@example.invalid', name: 'Test', phone: '0000000000', password: randomUUID() };
  assert.equal((await call('/manager/setup', {})).status, 404);
  assert.equal((await call('/customer/auth/register', data)).status, 200);
  assert.equal((await call('/customer/auth/login', data)).status, 403);
  assert.equal((await call('/customer/auth/register', data)).status, 200);
  assert.equal((await call('/customer/auth/verify-reg-otp', { email: data.email, otp })).status, 200);
  const login = await call('/customer/auth/login', data);
  assert.equal(login.status, 200);
  const { token } = await login.json();
  assert.equal((await call('/customer/auth/me', undefined, token)).status, 200);
  assert.equal((await call('/manager/dashboard', undefined, token)).status, 403);
  const profile = { name: 'Updated', email: 'second@example.invalid', currentPassword: data.password };
  assert.equal((await call('/customer/auth/profile', profile, token, 'PUT')).status, 202);
  assert.equal((await (await call('/customer/auth/me', undefined, token)).json()).customer.email, data.email);
  assert.equal((await call('/customer/auth/profile', { ...profile, emailOtp: otp }, token, 'PUT')).status, 200);
  assert.equal((await (await call('/customer/auth/me', undefined, token)).json()).customer.email, profile.email);
  assert.equal((await call('/customer/auth/logout', {}, token)).status, 200);
  assert.equal((await call('/customer/auth/me', undefined, token)).status, 401);
  const manager = await require('../models/Manager').create({ name: 'Manager fixture', email: 'manager@example.invalid', password: data.password });
  const managerToken = jwt.sign({ role: 'manager', id: manager.id }, process.env.JWT_SECRET);
  const fresh = await (await call('/customer/auth/login', data)).json();
  const customerPath = '/manager/customers/' + fresh.customer._id;
  assert.equal((await call(customerPath + '/block', { reason: 'Fixture' }, managerToken, 'PUT')).status, 200);
  assert.equal((await call('/customer/auth/me', undefined, fresh.token)).status, 403);
  assert.equal((await call(customerPath + '/unblock', {}, managerToken, 'PUT')).status, 200);
  assert.equal((await call('/customer/auth/me', undefined, fresh.token)).status, 401);
  const { customer: managed } = await (await call(customerPath, undefined, managerToken)).json();
  for (const field of ['password', 'sessionVersion', 'regOtp', 'resetOtp', 'pendingEmail', 'addresses'])
    assert.equal(Object.hasOwn(managed, field), false);
  const staff = await require('../models/Staff').create({ name: 'Test', email: data.email, password: data.password, createdBy: manager._id, permissions: { manageOrders: false, manageCoupons: true } });
  const staffToken = jwt.sign({ role: 'staff', id: staff.id }, process.env.JWT_SECRET);
  assert.equal((await call('/orders/all', undefined, staffToken)).status, 403);
  const couponInput = { code: 'FIXTURE', discountType: 'percentage', discountValue: 101 };
  assert.equal((await call('/coupons', couponInput, staffToken)).status, 400);
  const couponResponse = await call('/coupons', { ...couponInput, discountValue: 20, usedCount: 42 }, staffToken);
  assert.equal(couponResponse.status, 201);
  const { coupon } = await couponResponse.json();
  assert.equal(coupon.usedCount, 0);
  assert.equal((await call('/coupons/' + coupon._id, { discountValue: -1 }, staffToken, 'PUT')).status, 400);
  assert.equal((await call('/products', { name: 'Invalid', category: 'indoor', price: 50, discountPrice: 75 }, staffToken)).status, 400);
  const created = await call('/products', { name: 'Test plant', price: 50, category: 'indoor', stock: 2 }, staffToken);
  assert.equal(created.status, 201);
  const { product } = await created.json();
  assert.equal((await call('/products/staff/' + product._id, undefined, staffToken)).status, 200);
  assert.equal((await call('/products/' + product._id + '/stock', { stock: -1 }, staffToken, 'PATCH')).status, 400);
  assert.equal((await call('/products/' + product._id, undefined, staffToken, 'DELETE')).status, 200);
  assert.equal((await call('/products/' + product._id, undefined)).status, 404);
  assert.ok(await require('../models/Product').exists({ _id: product._id }));
  const staffPath = '/manager/staff/' + staff.id;
  assert.equal((await call(staffPath, { isActive: 'false' }, managerToken, 'PUT')).status, 400);
  assert.equal((await call(staffPath, { isActive: false }, managerToken, 'PUT')).status, 200);
  assert.equal((await call(staffPath, { isActive: true }, managerToken, 'PUT')).status, 200);
  assert.equal((await call('/staff/auth/me', undefined, staffToken)).status, 401);
});

test('email preflight reports legacy collisions without changing accounts', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  const { checkCustomerEmails } = require('../scripts/checkCustomerEmails');
  const collection = mongoose.connection.db.collection('legacy_email_fixture');
  await collection.insertMany([{ email: ' TEST@example.invalid ' }, { email: 'test@example.invalid' }, { email: '' }, {}]);
  assert.deepEqual(await checkCustomerEmails(collection), { collisions: 1, nonCanonical: 1, emptyStrings: 1 });
  assert.equal(await collection.countDocuments(), 4);
  const staged = mongoose.connection.db.collection('normalized_fixture');
  await staged.createIndex({ email: 1 }, { name: 'normalized_email_unique', unique: true, partialFilterExpression: { email: { $type: 'string' } } });
  await staged.insertMany([{}, {}, { email: 'test@example.invalid' }]);
  await assert.rejects(staged.insertOne({ email: 'test@example.invalid' }), { code: 11000 });
});
