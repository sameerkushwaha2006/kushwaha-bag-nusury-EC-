const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const mongoose = require('mongoose');
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

test('Google sign-in, registration and explicit linking use verified identities and one-time challenges', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  process.env.GOOGLE_CLIENT_ID = 'development-fixture.apps.googleusercontent.com';
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  await Customer.init();
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const claims = new Map();
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async ({ idToken, audience }) => {
    assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
    if (!claims.has(idToken)) throw new Error('Untrusted fixture');
    return { getPayload: () => claims.get(idToken) };
  });
  function request(path, body, token) {
    return fetch(`http://127.0.0.1:${server.address().port}/api/customer/auth${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body && JSON.stringify(body),
    });
  }
  async function challenge(sub, email, extra = {}) {
    const { nonce } = await (await request('/google/challenge', {})).json();
    const credential = randomUUID();
    claims.set(credential, { nonce, sub, email, email_verified: true, ...extra });
    return { nonce, credential };
  }
  const existing = await Customer.create({
    name: 'Local fixture', email: 'existing@gmail.com', phone: '0000000001',
    password: 'only-for-tests', isEmailVerified: true,
  });
  const existingToken = jwt.sign({ id: existing.id, role: 'customer', version: 0 }, process.env.JWT_SECRET);
  const link = await challenge('existing-google-subject', existing.email);
  assert.equal((await request('/google/login', link)).status, 409);
  assert.equal((await request('/google/link', { ...link, currentPassword: 'wrong' }, existingToken)).status, 403);
  assert.equal((await request('/google/link', { ...link, currentPassword: 'only-for-tests' }, existingToken)).status, 200);
  assert.equal((await request('/google/link', { ...link, currentPassword: 'only-for-tests' }, existingToken)).status, 401);
  const login = await challenge('existing-google-subject', existing.email);
  const authorization = await request('/google/login', login);
  assert.equal(authorization.status, 200);
  assert.equal((await authorization.json()).customer._id, existing.id);
  assert.equal((await request('/google/login', login)).status, 401);
  const unknown = await challenge('new-google-subject', 'new@gmail.com');
  const initial = await request('/google/login', unknown);
  assert.equal(initial.status, 422);
  assert.equal((await initial.json()).phoneRequired, true);
  const signup = await request('/google/login', { ...unknown, phone: '0000000002' });
  assert.equal(signup.status, 200);
  assert.equal(jwt.verify((await signup.json()).token, process.env.JWT_SECRET).role, 'customer');
  const mismatch = await challenge('third-subject', 'third@gmail.com', { nonce: 'wrong' });
  assert.equal((await request('/google/login', mismatch)).status, 401);
});
