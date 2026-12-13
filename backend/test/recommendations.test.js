const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

test('recommends only available related plants in relevance order', async (t) => {
  assert.ok(process.env.TEST_MONGODB_URI, 'Set TEST_MONGODB_URI to a development MongoDB server');
  await mongoose.connect(process.env.TEST_MONGODB_URI, {
    dbName: `recommendations_test_${randomUUID()}`,
    serverSelectionTimeoutMS: 5000
  });
  t.after(async () => {
    try {
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });

  const app = express();
  app.use('/api/products', require('../routes/products'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const [source, closest, matchingCategory] = await Product.create([
    { name: 'Source', category: 'indoor', tags: ['shade'], stock: 5, price: 100 },
    { name: 'Closest', category: 'indoor', tags: ['shade'], stock: 5, price: 100 },
    { name: 'Same category', category: 'indoor', stock: 5, price: 100 },
    { name: 'Shared tag', category: 'herb', tags: ['shade'], stock: 5, price: 100 },
    { name: 'Inactive', category: 'indoor', stock: 5, price: 100, isActive: false },
    { name: 'Sold out', category: 'indoor', price: 100 },
    { name: 'Unrelated', category: 'fruit', stock: 5, price: 100 }
  ]);

  const url = id => `http://127.0.0.1:${server.address().port}/api/products/${id}/recommendations`;
  const response = await fetch(url(source.id));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.success, true);
  assert.deepEqual(body.products.map(p => p.name), [closest.name, matchingCategory.name, 'Shared tag']);
  assert.equal((await fetch(url('invalid'))).status, 400);
  assert.equal((await fetch(url(new mongoose.Types.ObjectId()))).status, 404);
});
