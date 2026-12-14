const mongoose = require('mongoose');

const emailJob = new mongoose.Schema({
  nextAttemptAt: Date,
  attempts: { type: Number, default: 0 },
  claimId: String,
  sentAt: Date,
  failedAt: Date,
  skippedAt: Date
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  checkoutKey: { type: String, select: false },
  checkoutFingerprint: { type: String, select: false },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },

  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    image: String,
    price: Number,
    quantity: Number,
    category: String,
    batchAllocations: {
      type: [new mongoose.Schema({
        batchId: mongoose.Schema.Types.ObjectId,
        batch: String,
        quantity: Number
      }, { _id: false })],
      default: undefined,
      select: false
    }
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

  confirmationEmail: { type: emailJob, select: false },
  deliveryEmail: { type: emailJob, select: false },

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

orderSchema.index({ customer: 1, checkoutKey: 1 }, {
  unique: true,
  partialFilterExpression: { checkoutKey: { $type: 'string' } }
});

for (const field of ['confirmationEmail', 'deliveryEmail']) {
  const due = `${field}.nextAttemptAt`;
  orderSchema.index({ [due]: 1 }, { partialFilterExpression: { [due]: { $type: 'date' } } });
}

orderSchema.pre('save', function () {
  if (!this.orderNumber) this.orderNumber = `KBN-${this.id.toUpperCase()}`;
});

orderSchema.set('toJSON', {
  transform(doc, value) {
    delete value.checkoutKey;
    delete value.checkoutFingerprint;
    delete value.confirmationEmail;
    delete value.deliveryEmail;
    for (const item of value.items || []) delete item.batchAllocations;
    return value;
  }
});

module.exports = mongoose.model('Order', orderSchema);
