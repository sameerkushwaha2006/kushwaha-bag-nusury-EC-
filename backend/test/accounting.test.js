const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

test('supplier balances are atomic and cash reporting separates tax, discounts, refunds and sandbox receipts', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const Owner = require('../models/Owner');
  const Manager = require('../models/Manager');
  const Order = require('../models/Order');
  const PosSale = require('../models/PosSale');
  const { Purchase } = require('../models/Accounting');
  const { istDay } = require('../services/accountingReport');
  const password = 'only-for-tests';
  await Purchase.init();
  const [owner, manager, limited] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Manager.create({ name: 'Accounts', email: 'manager@example.invalid', password, permissions: { accounting: true } }),
    Manager.create({ name: 'Limited', email: 'limited@example.invalid', password }),
  ]);
  const token = (account, role = 'manager') => jwt.sign({ id: account.id, role, version: 0 }, process.env.JWT_SECRET);
  async function request(path, body, auth = token(manager), method = body === undefined ? 'GET' : 'POST', role = 'manager') {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + role + '/accounting' + path, {
      method, headers: { Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return { status: response.status, data: response.headers.get('content-type')?.includes('json') ? await response.json() : await response.text() };
  }
  assert.equal((await request('/suppliers', undefined, token(limited))).status, 403);
  const profile = { legalName: 'Nursery', address: 'Fixture Road', gstin: '09ABCDE1234F1Z5', stateCode: '09' };
  assert.equal((await request('/profile', profile, token(manager), 'PUT')).status, 403);
  assert.equal((await request('/profile', profile, token(owner, 'owner'), 'PUT', 'owner')).status, 200);

  const supplier = (await request('/suppliers', { name: 'Supplier', gstin: profile.gstin })).data.supplier;
  const day = istDay(new Date());
  const invoice = { supplier: supplier._id, reference: 'INV-1', day, description: 'Potting mix', subtotal: 500, tax: 90 };
  const bill = (await request('/purchases', invoice)).data.purchase;
  assert.equal(bill.tax, 9000);
  assert.equal(bill.outstanding, 59000);
  assert.equal((await request('/purchases', { ...invoice, reference: 'inv-1' })).status, 409);
  const path = '/purchases/' + bill._id + '/payments';
  const first = { key: randomUUID(), rupees: 400, method: 'bank_transfer', reference: 'Paid fixture' };
  const results = await Promise.all([request(path, first), request(path, { ...first, key: randomUUID() })]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  const used = results.find(row => row.status === 200).data.purchase.payments[0].key;
  assert.equal((await request(path, { ...first, key: used })).status, 200);
  assert.equal((await request('/suppliers')).data.suppliers[0].outstanding, 19000);
  assert.equal((await request('/expenses', { key: randomUUID(), kind: 'utilities', description: 'Water', rupees: 25.15, method: 'cash', reference: 'Fixture' })).status, 201);
  const now = new Date();
  await Order.create({ customer: new mongoose.Types.ObjectId(), phone: '1111111111', subtotal: 1035,
    totalAmount: 999, discount: 36, paymentStatus: 'paid', collectedAt: now, collectedMethod: 'offline_upi' });
  await Order.create({ customer: new mongoose.Types.ObjectId(), phone: '1111111111', subtotal: 500,
    totalAmount: 500, paymentStatus: 'paid', paymentMethod: 'razorpay_test', collectedAt: now });
  await PosSale.create({ lines: [], subtotalPaise: 20000, totalPaise: 19000, discountPaise: 1000, returnedAt: now,
    tender: 'cash', day, actor: owner._id, idempotencyKey: randomUUID(), fingerprint: 'fixture' });
  const url = '/reports?from=' + day + '&through=' + day + '&group=month';
  const summary = await request(url);
  assert.equal(summary.status, 200);
  assert.deepEqual(summary.data.totals, { receipts: 118900, refunds: 19000, discounts: 4600, outgoings: 42515, net: 57385 });
  assert.equal(summary.data.rows.find(row => row.method === 'sandbox').receipts, 50000);
  const csv = await request(url + '&format=csv');
  assert.match(csv.data, /Period,Source,Method/);
  assert.match(csv.data, /supplier_purchases,bank_transfer,0,0,0,40000,-40000/);
});
