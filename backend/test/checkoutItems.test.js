const assert = require('node:assert/strict');
const test = require('node:test');
const { normalizeCheckoutItems } = require('../utils/checkoutItems');

const product = '0123456789abcdef01234567';

test('joins repeated product lines before checking stock and uses server pricing', () => {
  assert.deepEqual(normalizeCheckoutItems([
    { product, quantity: 2, price: 0 },
    { product: product.toUpperCase(), quantity: 3 }
  ]), [{ product, quantity: 5 }]);
});

test('rejects invalid checkout input', () => {
  for (const items of [null, [], [{}], [{ product, quantity: -1 }], [{ product, quantity: 1.2 }],
    [{ product, quantity: '2' }], [{ product: 'bad-id', quantity: 1 }],
    [{ product, quantity: Number.MAX_SAFE_INTEGER }, { product, quantity: 1 }]]) {
    assert.equal(normalizeCheckoutItems(items), null);
  }
});
