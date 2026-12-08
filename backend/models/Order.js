const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  checkoutKey: String,
  checkoutFingerprint: String,
  orderNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    sku: String,
    variantLabel: String,
    stockUnit: String,
    batches: [{ _id: false, batch: mongoose.Schema.Types.ObjectId, quantity: Number }],
    image: String,
    price: Number,
    quantity: Number,
    category: String
  }],

  phone: { type: String, required: true },
  fulfillment: { type: String, enum: ['delivery', 'pickup'], default: 'delivery' },
  pickupLocation: String,
  deliveryAddress: {
    name: String, street: String, city: String,
    state: String, pincode: String, landmark: String
  },

  subtotal: { type: Number, required: true },
  deliveryCharge: { type: Number, default: 50 },
  discount: { type: Number, default: 0 },
  couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
  couponCode: { type: String, default: '' },
  totalAmount: { type: Number, required: true },

  paymentMethod: { type: String, default: 'cod' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },

  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'packing', 'shipped', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'cancelled'],
    default: 'placed'
  },

  statusHistory: [{
    status: String,
    note: String,
    updatedBy: String,
    timestamp: { type: Date, default: Date.now }
  }],

  notes: { type: String, default: '' },
  cancelReason: { type: String, default: '' },
  returnRequest: {
    reason: { type: String, maxlength: 1000 },
    requestedAt: Date,
    status: { type: String, enum: ['requested', 'approved', 'declined', 'refunded'] },
  },
  deliveredAt: Date,
  collectedAt: Date,
  collectedMethod: String,
  refundedAt: Date,
  cancelledAt: Date
}, { timestamps: true });

orderSchema.set('toJSON', { transform(_doc, result) {
  delete result.checkoutKey;
  delete result.checkoutFingerprint;
  return result;
} });

orderSchema.index({ customer: 1, couponId: 1 });
orderSchema.index({ orderStatus: 1, deliveredAt: 1 });
orderSchema.index({ collectedAt: 1 });
orderSchema.index({ refundedAt: 1 });
orderSchema.index({ customer: 1, checkoutKey: 1 }, { unique: true, partialFilterExpression: { checkoutKey: { $type: 'string' } } });
orderSchema.pre('save', function () {
  if (!this.orderNumber) this.orderNumber = 'KBN' + this._id.toHexString().toUpperCase();
});

module.exports = mongoose.model('Order', orderSchema);
