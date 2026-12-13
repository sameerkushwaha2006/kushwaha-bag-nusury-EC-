const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    image: String,
    price: Number,
    quantity: Number,
    category: String
  }],

  phone: { type: String, required: true },
  deliveryAddress: {
    name: String, street: String, city: String,
    state: String, pincode: String, landmark: String
  },

  deliverySlot: String,
  deliveryDate: String,
  deliverySeat: Number,
  returnRequest: {
    status: { type: String, enum: ['requested', 'approved', 'rejected', 'refunded'] },
    reason: String,
    requestedAt: Date,
    resolvedAt: Date,
    refundReference: String
  },
  subtotal: { type: Number, required: true },
  deliveryCharge: { type: Number, default: 50 },
  discount: { type: Number, default: 0 },
  couponCode: { type: String, default: '' },
  totalAmount: { type: Number, required: true },

  paymentMethod: { type: String, default: 'cod' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },

  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'packing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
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
  deliveredAt: Date,
  cancelledAt: Date
}, { timestamps: true });

orderSchema.index({ deliveryDate: 1, deliverySlot: 1, deliverySeat: 1 }, {
  unique: true,
  partialFilterExpression: { deliverySeat: { $exists: true } }
});

orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = 'KBN' + String(count + 1).padStart(5, '0');
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
