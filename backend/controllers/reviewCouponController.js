const { Review, Coupon } = require('../models/Others');
const Product = require('../models/Product');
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
    const { code, cartTotal } = req.body;
    if (typeof code !== 'string' || !Number.isFinite(cartTotal) || cartTotal < 0)
      return res.status(400).json({ success: false, message: 'Invalid coupon request' });
    const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
    const discount = require('../services/checkout').discountPaise(coupon, Math.round(cartTotal * 100)) / 100;
    res.json({ success: true, discount, coupon: { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue } });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Coupon unavailable' });
  }
};

// Staff: Coupon CRUD
exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

const { isRupeeAmount } = require('../utils/money');
const couponFields = ['code', 'discountType', 'discountValue', 'minOrderAmount', 'maxDiscount',
  'usageLimit', 'validFrom', 'validUntil', 'description', 'isActive'];

async function saveCoupon(req, res) {
  try {
    const coupon = req.params.id ? await Coupon.findById(req.params.id) : new Coupon();
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon unavailable' });
    for (const field of couponFields) {
      if (!Object.hasOwn(req.body, field)) continue;
      const value = req.body[field];
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value))
        return res.status(400).json({ success: false, message: 'Invalid coupon fields' });
      coupon.set(field, value === '' && ['maxDiscount', 'validUntil'].includes(field) ? undefined : value);
    }
    const amount = coupon.discountValue;
    if (!isRupeeAmount(amount) || amount <= 0 || (coupon.discountType === 'percentage' && amount > 100) ||
        !isRupeeAmount(coupon.minOrderAmount) || (coupon.maxDiscount != null && !isRupeeAmount(coupon.maxDiscount)) ||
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
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Coupon delete ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};
