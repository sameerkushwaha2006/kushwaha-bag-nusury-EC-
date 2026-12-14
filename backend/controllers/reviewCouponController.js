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
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// Get reviews
exports.getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('customer', 'name').sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// Validate coupon (customer)
exports.validateCoupon = async (req, res) => {
  try {
    const { code, cartTotal } = req.body;
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon invalid hai' });
    if (coupon.validUntil && coupon.validUntil < Date.now())
      return res.status(400).json({ success: false, message: 'Coupon expire ho gaya' });
    if (coupon.usedCount >= coupon.usageLimit)
      return res.status(400).json({ success: false, message: 'Coupon ki limit khatam ho gayi' });
    if (cartTotal < coupon.minOrderAmount)
      return res.status(400).json({ success: false, message: `Min order ₹${coupon.minOrderAmount} chahiye` });
    let discount = coupon.discountType === 'percentage'
      ? (cartTotal * coupon.discountValue) / 100 : coupon.discountValue;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    res.json({ success: true, discount: Math.floor(discount), coupon: { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// Staff: Coupon CRUD
exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({ success: true, coupon });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json({ success: true, coupon });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.deleteCoupon = async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Coupon delete ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
