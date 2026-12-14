const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

test('homepage catalog is bounded, excludes private fields and keeps collection ordering', async t => {
  assert.ok(process.env.TEST_MONGODB_URI);
  await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `catalog_test_${randomUUID()}` });
  t.after(async () => {
    try { await mongoose.connection.dropDatabase(); } finally { await mongoose.disconnect(); }
  });

  await Product.create([
    { name: 'Featured', category: 'indoor', price: 150, stock: 7, isFeatured: true, createdAt: new Date(0),
      images: ['front.jpg', 'back.jpg'], purchaseOrders: [{ _id: randomUUID(), supplier: 'Internal supplier' }] },
    { name: 'Popular', category: 'indoor', price: 180, stock: 9, sold: 25, createdAt: new Date(1000) },
    { name: 'Hidden', category: 'indoor', price: 250, sold: 100, isActive: false, isFeatured: true }
  ]);
  await Product.insertMany(Array.from({ length: 10 }, (_, index) => ({
    name: `Outdoor ${index}`, category: 'outdoor', price: 200 + index, createdAt: new Date(2000 + index)
  })));
  await Product.init();

  const app = express();
  app.use('/products', require('../routes/products'));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const endpoint = `http://127.0.0.1:${server.address().port}/products`;

  const response = await fetch(`${endpoint}/home`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /public/);
  const home = await response.json();
  assert.deepEqual(home.featured.map(plant => plant.name), ['Featured']);
  assert.deepEqual(home.featured[0].images, ['front.jpg']);
  assert.equal(home.featured[0].purchaseOrders, undefined);
  assert.equal(home.bestsellers[0].name, 'Popular');
  assert.equal(home.bestsellers.some(plant => plant.name === 'Hidden'), false);
  assert.equal(home.newest.length, 8);
  assert.equal(home.newest[0].name, 'Outdoor 9');

  const list = await fetch(`${endpoint}?category=indoor&page=1&limit=1`);
  assert.match(list.headers.get('cache-control'), /s-maxage=30/);
  const body = await list.json();
  assert.equal(body.total, 2);
  assert.equal(body.pages, 2);
  assert.equal(body.products[0].name, 'Popular');
  assert.equal((await fetch(`${endpoint}?page=-2`)).status, 400);
  assert.equal((await fetch(`${endpoint}?limit=101`)).status, 400);
  assert.equal((await fetch(`${endpoint}/staff/all`)).status, 401);
});
