const Manager = require('../models/Manager');

function withinCouponLimits(coupon, limits) {
  if (!limits || !Number.isFinite(limits.maxAmount) || !Number.isFinite(limits.maxPercent)) return false;
  if (coupon.discountType === 'percentage')
    return coupon.discountValue <= limits.maxPercent && coupon.maxDiscount != null && coupon.maxDiscount <= limits.maxAmount;
  return coupon.discountType === 'fixed' && coupon.discountValue <= limits.maxAmount;
}

async function assertCouponAuthority(coupon, session = null) {
  if (!coupon?.createdByManager) return;
  const manager = await Manager.findById(coupon.createdByManager).select('isActive permissions couponLimits').session(session);
  if (!manager?.isActive || manager.permissions?.coupons !== true || !withinCouponLimits(coupon, manager.couponLimits))
    throw Object.assign(new Error('Coupon unavailable'), { status: 400 });
}

module.exports = { withinCouponLimits, assertCouponAuthority };
