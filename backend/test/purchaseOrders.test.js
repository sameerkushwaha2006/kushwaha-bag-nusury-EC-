const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Staff = require('../models/Staff');

test('stock staff can receive a supplier order once and audit the batch', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `procurement_test_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });
  process.env.JWT_SECRET = randomUUID();
  const product = await Product.create({ name: 'Snake plant', stock: 4, stockThreshold: 0, category: 'indoor', price: 150 });
  const staff = await Staff.create({
    name: 'Stock team', email: 'stock@example.test', password: 'local-test-password',
    permissions: { manageStock: true }
  });
  const unauthorizedStaff = await Staff.create({
    name: 'Other staff', email: 'other@example.test', password: 'local-test-password',
    permissions: { manageStock: false }
  });
  const app = express();
  app.use(express.json());
  app.use('/api/products', require('../routes/products'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const base = `http://127.0.0.1:${server.address().port}/api/products/${product.id}`;
  const url = `${base}/purchase-orders`;
  const token = person => jwt.sign({ id: person.id, role: 'staff' }, process.env.JWT_SECRET);
  const call = (target, method = 'GET', body, person = staff) => fetch(target, {
    method,
    headers: { Authorization: `Bearer ${token(person)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const details = { requestId: randomUUID(), supplier: 'Local growers', quantity: 8, unitCostPaise: 5500 };
  assert.equal((await fetch(url)).status, 401);
  assert.equal((await call(url, 'POST', details, unauthorizedStaff)).status, 403);
  assert.equal((await call(url, 'POST', { ...details, quantity: 0 })).status, 400);
  assert.equal((await call(url, 'POST', details)).status, 201);
  assert.equal((await call(url, 'POST', details)).status, 200);
  assert.equal((await call(url, 'POST', { ...details, quantity: 12 })).status, 409);

  const open = await (await call(url)).json();
  assert.equal(open.product.openOrders.length, 1);
  assert.equal(open.product.stock, 4);
  const orderUrl = `${url}/${details.requestId}`;
  const receive = { status: 'received', batch: 'B-DEC' };
  const attempts = await Promise.all([call(orderUrl, 'PATCH', receive), call(orderUrl, 'PATCH', receive)]);
  assert.ok(attempts.some(response => response.status === 200));
  assert.ok(attempts.every(response => [200, 409].includes(response.status)));
  assert.equal((await call(orderUrl, 'PATCH', receive)).status, 200);
  assert.equal((await call(orderUrl, 'PATCH', { status: 'cancelled' })).status, 409);

  const record = await (await call(`${base}/stock/movements`)).json();
  assert.equal(record.product.stock, 12);
  assert.equal(record.product.stockMovements.length, 1);
  assert.equal(record.product.stockMovements[0].purchaseOrderId, details.requestId);
  assert.equal(record.product.stockMovements[0].batch, 'B-DEC');

  const cancelledId = randomUUID();
  assert.equal((await call(url, 'POST', { ...details, requestId: cancelledId })).status, 201);
  assert.equal((await call(`${url}/${cancelledId}`, 'PATCH', { status: 'cancelled' })).status, 200);
  assert.equal((await call(`${url}/${cancelledId}`, 'PATCH', receive)).status, 409);

  const closed = await (await call(url)).json();
  assert.equal(closed.product.stock, 12);
  assert.equal(closed.product.openOrders.length, 0);
  assert.deepEqual(closed.product.recentOrders.map(order => order.status), ['received', 'cancelled']);
  const publicProduct = await (await fetch(base)).json();
  assert.equal(publicProduct.product.purchaseOrders, undefined);
  assert.equal(publicProduct.product.stockMovements, undefined);
});
