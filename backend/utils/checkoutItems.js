function normalizeCheckoutItems(items) {
  if (!Array.isArray(items) || !items.length) return null;
  const quantities = new Map();

  for (const item of items) {
    if (typeof item?.product !== 'string' || !/^[a-f0-9]{24}$/i.test(item.product)) return null;
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) return null;

    const product = item.product.toLowerCase();
    const quantity = (quantities.get(product) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) return null;
    quantities.set(product, quantity);
  }

  return Array.from(quantities, ([product, quantity]) => ({ product, quantity }));
}

module.exports = { normalizeCheckoutItems };
