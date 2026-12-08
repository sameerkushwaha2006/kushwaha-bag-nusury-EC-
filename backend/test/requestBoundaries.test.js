const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readPagination } = require('../utils/pagination');

test('pagination bounds preserve normal sizes and reject ambiguous inputs', () => {
  assert.deepEqual(readPagination({ page: '2', limit: '20' }, 12, 100), { page: 2, limit: 20, offset: 20 });
  for (const query of [{ page: '0' }, { limit: '0' }, { limit: '101' }, { limit: ['12', '20'] }, { page: '1.5' }])
    assert.throws(() => readPagination(query, 12, 100), { status: 400 });
});

test('API supplies response security headers and keeps account paths private', async t => {
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const publicResponse = await fetch(base + '/');
  assert.equal(publicResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(publicResponse.headers.get('x-frame-options'), 'DENY');
  assert.equal(publicResponse.headers.get('x-powered-by'), null);
  assert.match(publicResponse.headers.get('content-security-policy'), /frame-ancestors 'none'/);

  const privateResponse = await fetch(base + '/api/customer/bookings');
  assert.equal(privateResponse.status, 401);
  assert.equal(privateResponse.headers.get('cache-control'), 'private, no-store');

  const largeBody = await fetch(base + '/api/customer/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: 'a'.repeat(513 * 1024) }),
  });
  assert.equal(largeBody.status, 413);
});
