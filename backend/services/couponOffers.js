const Order = require('../models/Order');
const { categories } = require('./categories');
const { assertCouponAuthority } = require('./couponAuthority');

function reject(message) { throw Object.assign(new Error(message), { status: 400 }); }

function discountPaise(coupon, subtotal, now = new Date(), eligible = subtotal, shipping = 0) {
  if (!coupon || !coupon.isActive || coupon.validFrom > now || (coupon.validUntil && coupon.validUntil <= now) ||
      coupon.usedCount >= coupon.usageLimit || subtotal < Math.round(coupon.minOrderAmount * 100))
    reject('Coupon unavailable');
  if (coupon.discountType === 'free_delivery') {
    if (shipping <= 0) reject('This coupon requires a delivery charge');
    return shipping;
  }
  const value = coupon.discountValue;
  if (!Number.isFinite(value) || value < 0 || (coupon.discountType === 'percentage' && value > 100))
    reject('Invalid discount');
  const reduction = coupon.discountType === 'percentage'
    ? Number((BigInt(eligible) * BigInt(Math.round(value * 100)) + 5000n) / 10000n)
    : Math.round(value * 100);
  const cap = coupon.maxDiscount == null ? eligible : Math.round(coupon.maxDiscount * 100);
  return Math.max(0, Math.min(eligible, cap, reduction));
}

async function couponOffer(coupon, { items, subtotal, shipping = 0, customerId, session = null }) {
  if (!coupon) reject('Coupon unavailable');
  await assertCouponAuthority(coupon, session);
  if (coupon.firstOrderOnly || coupon.perCustomerLimit) {
    if (!customerId) reject('This coupon requires a customer account');
    if (coupon.firstOrderOnly && await Order.exists({ customer: customerId, orderStatus: { $ne: 'cancelled' } }).session(session))
      reject('This coupon is for your first order');
    if (coupon.perCustomerLimit) {
      const used = await Order.countDocuments({
        customer: customerId,
        $or: [{ couponId: coupon._id }, { couponId: null, couponCode: coupon.code }],
      }).session(session);
      if (used >= coupon.perCustomerLimit) reject('You have reached the limit for this coupon');
    }
  }
  const productIds = new Set((coupon.products || []).map(String));
  const categoriesAllowed = new Set(coupon.categories || []);
  let eligible = subtotal;
  if (productIds.size || categoriesAllowed.size) {
    if (!items?.length) reject('Add an eligible product before applying this coupon');
    const taxonomy = categoriesAllowed.size ? await categories() : [];
    const parents = new Map(taxonomy.map(category => [category.slug, category.parent]));
    eligible = items.reduce((total, item) => {
      const matches = productIds.has(String(item.product)) || categoriesAllowed.has(item.category) ||
        categoriesAllowed.has(parents.get(item.category));
      return matches ? total + (item.lineTotalPaise ?? Math.round(item.price * 100) * item.quantity) : total;
    }, 0);
    if (!eligible) reject('The cart does not contain eligible products');
  }
  return discountPaise(coupon, subtotal, new Date(), eligible, shipping);
}

module.exports = { discountPaise, couponOffer };
