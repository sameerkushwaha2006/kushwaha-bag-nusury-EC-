const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateRuntime } = require('../config/runtime');

test('runtime validates production configuration before startup', () => {
  const production = {
    NODE_ENV: 'production', PORT: '3000', MONGODB_URI: 'mongodb://127.0.0.1/nursery_test',
    CORS_ORIGINS: 'https://nursery.example.invalid', JWT_SECRET: 'a'.repeat(32),
  };
  assert.equal(validateRuntime(production), 3000);
  assert.throws(() => validateRuntime({ ...production, MONGODB_URI: '' }), /MONGODB_URI/);
  assert.throws(() => validateRuntime({ ...production, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(() => validateRuntime({ ...production, CORS_ORIGINS: 'http://nursery.example.invalid' }), /HTTPS/);
  assert.throws(() => validateRuntime({ ...production, TRUST_PROXY_HOPS: '4' }), /TRUST_PROXY_HOPS/);
  assert.throws(() => validateRuntime({ ...production, PORT: '65536' }), /PORT/);
});

test('a process without MongoDB is alive and not ready', async t => {
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const live = await fetch(base + '/healthz');
  const ready = await fetch(base + '/readyz');
  assert.equal(live.status, 200);
  assert.equal(ready.status, 503);
  assert.equal(ready.headers.get('cache-control'), 'no-store');
});
