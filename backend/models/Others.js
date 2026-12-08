const mongoose = require('mongoose');

// ---- REVIEW ----
const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '' },
  isVerifiedPurchase: { type: Boolean, default: false }
}, { timestamps: true });

reviewSchema.index({ product: 1, customer: 1 }, { unique: true });
const Review = mongoose.model('Review', reviewSchema);

// ---- COUPON ----
const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 80 },
  createdByManager: { type: mongoose.Schema.Types.ObjectId, ref: 'Manager', index: true },
  discountType: { type: String, enum: ['percentage', 'fixed', 'free_delivery'], required: true },
  discountValue: { type: Number, required: true },
  minOrderAmount: { type: Number, default: 0 },
  maxDiscount: { type: Number },
  usageLimit: { type: Number, default: 100 },
  firstOrderOnly: { type: Boolean, default: false },
  perCustomerLimit: { type: Number },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  categories: [String],
  usedCount: { type: Number, default: 0 },
  validFrom: { type: Date, default: Date.now },
  validUntil: { type: Date },
  isActive: { type: Boolean, default: true },
  description: { type: String, default: '' }
}, { timestamps: true, optimisticConcurrency: true });

const Coupon = mongoose.model('Coupon', couponSchema);

// ---- NOTIFICATION ----
const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['low_stock', 'out_of_stock', 'new_order', 'new_customer', 'penalty_issued']
  },
  title: String,
  message: String,
  data: mongoose.Schema.Types.Mixed,
  isRead: { type: Boolean, default: false },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Review, Coupon, Notification };
