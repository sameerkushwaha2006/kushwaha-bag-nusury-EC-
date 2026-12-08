const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const { forecast, currentWeek, weekMs } = require('../services/demandForecast');

test('forecast uses Indian Monday cutoffs and withholds unreliable suggestions', () => {
  assert.equal(currentWeek(new Date('2026-12-06T18:40:00.000Z')).toISOString(), '2026-12-06T18:30:00.000Z');
  assert.equal(forecast([1, 2, 3], 7, 0).reliability, 'insufficient_history');
  assert.equal(forecast(Array(8).fill(12).concat([0, 0, 0, 0]), 7, 0).reliability, 'insufficient_recent_sales');
  assert.equal(forecast([1, 100, 1, 100, 1, 100, 1, 100, 1, 100, 1, 100], 7, 0).reliability, 'unstable');
  assert.equal(forecast(Array(13).fill(30), 14, 10).suggestedRestock, 50);
});

test('forecast includes real completed sales and batch availability under delegated reports access', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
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
  const Product = require('../models/Product');
  const StockBatch = require('../models/StockBatch');
  const password = 'fixture-only';
  const monday = +currentWeek();
  const latest = new Date(monday - weekMs + 3600000);
  const [owner, manager, restricted, product] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Manager.create({ name: 'Manager', email: 'manager@example.invalid', password, permissions: { reports: true } }),
    Manager.create({ name: 'Limited', email: 'limited@example.invalid', password }),
    Product.create({ name: 'Planter', category: 'indoor', stock: 30, price: 100, batchTracked: true,
      createdAt: new Date(monday - 17 * weekMs) }),
  ]);
  await StockBatch.create({ product: product._id, code: 'fresh', stock: 7, expiresOn: '2099-01-01' });
  const item = { product: product._id, quantity: 5 };
  const online = { customer: new mongoose.Types.ObjectId(), phone: '1111111111', subtotal: 500, totalAmount: 500,
    deliveredAt: latest, orderStatus: 'delivered', items: [item] };
  await Order.create(online);
  await Order.create({ ...online, paymentMethod: 'razorpay_test' });
  await Order.create({ ...online, orderStatus: 'cancelled' });
  await Order.create({ ...online, paymentStatus: 'refunded' });
  await PosSale.create({ lines: [{ ...item, name: 'Planter', pricePaise: 10000 }], totalPaise: 50000,
    subtotalPaise: 50000, day: '2026-01-01', tender: 'cash', actor: owner._id, fingerprint: 'fixture',
    idempotencyKey: randomUUID(), createdAt: latest });
  async function fetchReport(account, role = 'manager', query = '?leadDays=21') {
    const token = jwt.sign({ id: account.id, role, version: 0 }, process.env.JWT_SECRET);
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + role + '/demand' + query, {
      headers: { Authorization: 'Bearer ' + token },
    });
    return { status: response.status, data: await response.json() };
  }

  assert.equal((await fetchReport(restricted)).status, 403);
  assert.equal((await fetchReport(owner, 'owner', '?leadDays=100')).status, 400);
  const result = await fetchReport(manager);
  assert.equal(result.status, 200);
  assert.equal(result.data.leadDays, 21);
  const reported = result.data.items[0];
  assert.equal(reported.available, 7);
  assert.deepEqual(reported.trend.at(-1), { from: new Date(monday - weekMs).toISOString(), counter: 5, online: 5 });
  assert.equal(reported.forecast.reliability, 'insufficient_history');
});
