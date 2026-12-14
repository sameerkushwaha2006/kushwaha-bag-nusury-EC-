const { Review, Coupon } = require('../models/Others');
const Product = require('../models/Product');
const { withinCouponLimits } = require('../services/couponAuthority');
const Order = require('../models/Order');

// Add review
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating) return res.status(400).json({ success: false, message: 'Rating dena zaruri hai' });
    const existing = await Review.findOne({ product: req.params.productId, customer: req.customer._id });
    if (existing) return res.status(400).json({ success: false, message: 'Aapne pehle review de diya hai' });
    const delivered = await Order.findOne({
      customer: req.customer._id,
      'items.product': req.params.productId,
      orderStatus: 'delivered'
    });
    await Review.create({ product: req.params.productId, customer: req.customer._id, rating, comment, isVerifiedPurchase: !!delivered });
    const reviews = await Review.find({ product: req.params.productId });
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await Product.findByIdAndUpdate(req.params.productId, { ratings: parseFloat(avg.toFixed(1)), numReviews: reviews.length });
    res.status(201).json({ success: true, message: 'Review submit ho gaya!' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// Get reviews
exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('customer', 'name').sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// Validate coupon (customer)
exports.validateCoupon = async (req, res) => {
  try {
    const { code, cartTotal, items: input, fulfillment } = req.body;
    if (typeof code !== 'string' || !code.trim() || code.length > 80)
      return res.status(400).json({ success: false, message: 'Invalid coupon request' });
    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    let items = [];
    let subtotal = 0;
    if (input !== undefined) {
      const lines = require('../services/checkout').cartLines(input);
      const products = await Product.find({ _id: { $in: lines.map(([id]) => id) }, isActive: true, stockUnit: { $ne: 'g' } })
        .select('price discountPrice category');
      const byId = new Map(products.map(product => [product.id, product]));
      for (const [id, quantity] of lines) {
        const product = byId.get(id);
        if (!product) return res.status(409).json({ success: false, message: 'A cart product is unavailable' });
        const price = product.discountPrice > 0 ? product.discountPrice : product.price;
        subtotal += Math.round(price * 100) * quantity;
        items.push({ product: id, category: product.category, price, quantity });
      }
    } else {
      if (!isRupeeAmount(cartTotal)) return res.status(400).json({ success: false, message: 'Invalid coupon request' });
      subtotal = Math.round(cartTotal * 100);
    }
    if (!Number.isSafeInteger(subtotal)) return res.status(400).json({ success: false, message: 'Invalid cart total' });
    const settings = await require('../models/DeliverySettings').deliverySettings();
    const shipping = fulfillment === 'pickup' || (settings.freeDeliveryAt !== null && subtotal >= Math.round(settings.freeDeliveryAt * 100))
      ? 0 : Math.round(settings.deliveryFee * 100);
    const discount = await require('../services/couponOffers').couponOffer(coupon, {
      items, subtotal, shipping, customerId: req.customer._id,
    }) / 100;
    res.json({ success: true, discount, coupon: { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Coupon unavailable' });
  }
};

// Staff: Coupon CRUD
const couponScope = req => req.manager ? { createdByManager: req.manager._id } : {};

exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find(couponScope(req)).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

const { isRupeeAmount } = require('../utils/money');
const couponFields = ['code', 'discountType', 'discountValue', 'minOrderAmount', 'maxDiscount',
  'usageLimit', 'validFrom', 'validUntil', 'description', 'isActive', 'firstOrderOnly', 'perCustomerLimit', 'products', 'categories'];

async function saveCoupon(req, res) {
  try {
    const scope = couponScope(req);
    const coupon = req.params.id ? await Coupon.findOne({ _id: req.params.id, ...scope }) : new Coupon(scope);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon unavailable' });
    for (const field of couponFields) {
      if (!Object.hasOwn(req.body, field)) continue;
      const value = req.body[field];
      if (['products', 'categories'].includes(field)) {
        const valid = field === 'products' ? require('mongoose').isObjectIdOrHexString : require('../services/categories').validSlug;
        if (!Array.isArray(value) || value.length > 100 || value.some(item => typeof item !== 'string' || !valid(item)))
          return res.status(400).json({ success: false, message: 'Invalid coupon scope' });
        coupon.set(field, [...new Set(value)]);
        continue;
      }
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value))
        return res.status(400).json({ success: false, message: 'Invalid coupon fields' });
      coupon.set(field, value === '' && ['maxDiscount', 'validUntil', 'perCustomerLimit'].includes(field) ? undefined : value);
    }
    if (typeof coupon.code !== 'string' || !/^[A-Z0-9][A-Z0-9_-]{0,79}$/.test(coupon.code))
      return res.status(400).json({ success: false, message: 'Use letters, numbers, hyphens or underscores for the code' });
    if (!coupon.isNew && coupon.usedCount > 0 && coupon.isModified('code'))
      return res.status(409).json({ success: false, message: 'A redeemed coupon code cannot be renamed' });
    if (coupon.discountType === 'free_delivery') coupon.discountValue = 0;
    if (req.manager) {
      if (coupon.discountType === 'percentage' && coupon.maxDiscount == null) coupon.maxDiscount = req.manager.couponLimits?.maxAmount;
      if (!withinCouponLimits(coupon, req.manager.couponLimits))
        return res.status(403).json({ success: false, message: 'The coupon exceeds the Owner-approved limits' });
    }
    const amount = coupon.discountValue;
    if (!isRupeeAmount(amount) || (coupon.discountType !== 'free_delivery' && amount <= 0) || (coupon.discountType === 'percentage' && amount > 100) ||
        !isRupeeAmount(coupon.minOrderAmount) || (coupon.maxDiscount != null && !isRupeeAmount(coupon.maxDiscount)) ||
        (coupon.perCustomerLimit != null && (!Number.isSafeInteger(coupon.perCustomerLimit) || coupon.perCustomerLimit < 1)) ||
        !Number.isSafeInteger(coupon.usageLimit) || coupon.usageLimit < 1 || !coupon.validFrom ||
        (coupon.validUntil && coupon.validUntil <= coupon.validFrom))
      return res.status(400).json({ success: false, message: 'Invalid coupon value, limit or date range' });
    await coupon.save();
    res.status(req.params.id ? 200 : 201).json({ success: true, coupon });
  } catch (err) {
    const status = err.name === 'ValidationError' || err.name === 'CastError' ? 400
      : err.name === 'VersionError' || err.code === 11000 ? 409 : 500;
    res.status(status).json({ success: false, message: 'Coupon could not be saved' });
  }
}

exports.createCoupon = saveCoupon;
exports.updateCoupon = saveCoupon;

exports.deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findOneAndUpdate({ _id: req.params.id, ...couponScope(req) }, { isActive: false }, { returnDocument: 'after' });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon unavailable' });
    res.json({ success: true, message: 'Coupon disabled' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};
