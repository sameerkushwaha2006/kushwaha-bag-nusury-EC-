const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');

test('plant guide abstains on ambiguous matching and only recommends verified in-stock plants', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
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
  const Customer = require('../models/Customer');
  const Product = require('../models/Product');
  const password = 'fixture-only';
  const [owner, customer, aloe, other] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Customer.create({ name: 'Customer', phone: '1111111111', password }),
    Product.create({ name: 'Aloe', botanicalName: 'Aloe vera', category: 'indoor', price: 199, stock: 1, purchaseCost: 30 }),
    Product.create({ name: 'Other plant', botanicalName: 'Fixture plant', category: 'indoor', price: 260, stock: 0 }),
  ]);
  const token = (user, role = user.role) => jwt.sign({ id: user.id, role, version: 0 }, process.env.JWT_SECRET);
  async function request(path, auth, method = 'GET', body) {
    const reply = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method, headers: { Authorization: 'Bearer ' + auth }, body,
    });
    return { status: reply.status, data: await reply.json() };
  }

  const raw = Buffer.alloc(24 * 24 * 3);
  for (let index = 0; index < raw.length / 3; index++) {
    const colour = index % 24 > 7 && index % 24 < 17 ? [24, 162, 96] : [230, 215, 172];
    raw.set(colour, index * 3);
  }
  const fixture = await sharp(raw, { raw: { width: 24, height: 24, channels: 3 } }).png().toBuffer();
  const plain = await sharp({ create: { width: 24, height: 24, channels: 3, background: 'green' } }).png().toBuffer();
  const photo = (data, fields = {}) => {
    const form = new FormData();
    form.append('photo', new Blob([data]), 'fixture.png');
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    return form;
  };
  const consult = '/customer/plant-guide';
  const manage = '/owner/plant-guide';
  const profile = { light: 'indirect', space: 'small', effort: 'low', verified: 'true' };
  const prefs = '?light=indirect&space=balcony&effort=low';
  const save = (product, data = fixture) => request(manage + '/' + product.id, token(owner, 'owner'), 'PUT', photo(data, profile));
  const identify = data => request(consult + '/identify', token(customer), 'POST', photo(data, { symptom: 'wilting' }));
  assert.equal((await request(manage, token(customer))).status, 403);
  assert.equal((await save(aloe, plain)).status, 400);
  const saved = await save(aloe);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.reference.descriptor, undefined);
  assert.equal((await identify(plain)).data.matches.length, 0);
  const comparison = (await identify(fixture)).data;
  assert.equal(comparison.matches[0].botanicalName, 'Aloe vera');
  assert.equal(comparison.matches[0].product.purchaseCost, undefined);
  assert.match(comparison.uncertainty, /cannot confirm/);
  assert.match(comparison.guidance.uncertainty, /uncertain/);
  assert.equal((await save(other)).status, 200);
  assert.equal((await identify(fixture)).data.matches.length, 0);
  const suggestions = (await request(consult + '/recommendations' + prefs, token(customer))).data.recommendations;
  assert.deepEqual(suggestions.map(row => row.product.name), ['Aloe']);
  await Product.updateOne({ _id: aloe._id }, { $set: { botanicalName: 'Aloe barbadensis' } });
  assert.deepEqual((await request(consult + '/recommendations' + prefs, token(customer))).data.recommendations, []);
  assert.equal((await request(manage + '/' + other.id + '/archive', token(owner, 'owner'), 'PATCH')).status, 200);
  assert.equal((await identify(fixture)).data.matches.length, 0);
});
