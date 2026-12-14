const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Staff = require('../models/Staff');
const Order = require('../models/Order');
const { issueOtp } = require('../utils/otp');

test('protects setup, OTP, sessions and staff order data', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `auth_security_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });
  process.env.JWT_SECRET = randomUUID();
  delete process.env.MANAGER_SETUP_SECRET;
  delete process.env.AUTH_COOKIE_SESSIONS;

  const app = express();
  app.use(express.json());
  app.use('/api/manager', require('../routes/manager'));
  app.use('/api/customer/auth', require('../routes/customerAuth'));
  app.use('/api/orders', require('../routes/orders'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const call = (path, method = 'GET', body, headers = {}) => fetch(
    `http://127.0.0.1:${server.address().port}/api${path}`,
    { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }
  );
  const auth = (person, role) => ({ Authorization: `Bearer ${jwt.sign({ id: person.id, role }, process.env.JWT_SECRET)}` });
  const setup = { name: 'Manager', email: 'manager@example.test', password: 'local-test-password' };
  assert.equal((await call('/manager/setup', 'POST', setup)).status, 404);
  process.env.MANAGER_SETUP_SECRET = randomUUID();
  assert.equal((await call('/manager/setup', 'POST', setup)).status, 403);
  const header = { 'X-Manager-Setup-Secret': process.env.MANAGER_SETUP_SECRET };
  const setups = await Promise.all([call('/manager/setup', 'POST', setup, header), call('/manager/setup', 'POST', setup, header)]);
  assert.equal(setups.filter(response => response.status === 201).length, 1);

  const customer = await Customer.create({
    name: 'Customer', email: 'customer@example.test', phone: '9876543210',
    password: 'local-test-password', isEmailVerified: true
  });
  const otp = issueOtp(customer.id, 'customer-reset');
  await Customer.updateOne({ _id: customer.id }, { resetOtp: otp.hash, resetOtpExpiry: otp.expiry });
  const me = await (await call('/customer/auth/me', 'GET', undefined, auth(customer, 'customer'))).json();
  assert.equal(me.customer.resetOtp, undefined);
  assert.equal(me.customer.resetOtpExpiry, undefined);
  assert.equal(me.customer.password, undefined);
  assert.equal((await call('/customer/auth/profile', 'PUT', { name: 'Customer', email: 'other@example.test' }, auth(customer, 'customer'))).status, 400);

  const reset = { phone: customer.phone, otp: otp.code, newPassword: 'new-test-password' };
  const resetResponses = await Promise.all([call('/customer/auth/reset-password', 'POST', reset), call('/customer/auth/reset-password', 'POST', reset)]);
  assert.equal(resetResponses.filter(response => response.status === 200).length, 1);
  assert.equal((await call('/customer/auth/me', 'GET', undefined, auth(customer, 'customer'))).status, 401);
  assert.equal((await call('/customer/auth/reset-password', 'POST', reset)).status, 400);

  const staff = await Staff.create({ name: 'Stock team', email: 'staff@example.test', password: setup.password, permissions: { manageOrders: false } });
  await Order.create({ customer: customer.id, phone: customer.phone, deliveryAddress: { street: 'Private street' }, subtotal: 100, totalAmount: 150 });
  assert.equal((await call('/orders/all', 'GET', undefined, auth(staff, 'staff'))).status, 403);
  assert.equal((await call(`/orders/${customer.id}/status`, 'PUT', { status: 'confirmed' }, auth(staff, 'staff'))).status, 403);
  await Staff.updateOne({ _id: staff.id }, { 'permissions.manageOrders': true });
  const list = await (await call('/orders/all', 'GET', undefined, auth(staff, 'staff'))).json();
  assert.equal(list.orders.length, 1);
  assert.equal(list.orders[0].deliveryAddress, undefined);
  assert.equal(list.orders[0].customer.email, undefined);

  process.env.AUTH_COOKIE_SESSIONS = 'true';
  const sessionHeader = { 'X-Nursery-Session': '1' };
  const login = await call('/customer/auth/login', 'POST', { phone: customer.phone, password: reset.newPassword }, sessionHeader);
  assert.equal(login.status, 200);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.equal((await login.json()).token, undefined);
  const cookie = { Cookie: setCookie.split(';')[0] };
  assert.equal((await call('/customer/auth/me', 'GET', undefined, cookie)).status, 200);
  assert.equal((await call('/customer/auth/profile', 'PUT', { name: 'Updated name' }, cookie)).status, 403);
  assert.equal((await call('/customer/auth/profile', 'PUT', { name: 'Updated name' }, { ...cookie, ...sessionHeader })).status, 200);
  const logout = await call('/customer/auth/logout', 'POST', undefined, { ...cookie, ...sessionHeader });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie'), /^kbn_customer_session=;/);

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal((await call('/customer/auth/login', 'POST', { phone: '9999999999', password: 'wrong-password' }, sessionHeader)).status, 401);
  }
  const blocked = await call('/customer/auth/login', 'POST', { phone: '9999999999', password: 'wrong-password' }, sessionHeader);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});
