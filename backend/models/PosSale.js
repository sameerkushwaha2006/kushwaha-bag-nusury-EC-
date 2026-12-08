const mongoose = require('mongoose');

const line = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  sku: String,
  name: { type: String, required: true },
  stockUnit: String,
  batches: [{ _id: false, batch: mongoose.Schema.Types.ObjectId, quantity: Number }],
  quantity: { type: Number, required: true },
  pricePaise: { type: Number, required: true },
  lineTotalPaise: Number,
}, { _id: false });

const schema = new mongoose.Schema({
  lines: { type: [line], required: true },
  couponCode: String,
  subtotalPaise: { type: Number, required: true },
  discountPaise: { type: Number, default: 0 },
  totalPaise: { type: Number, required: true },
  day: String,
  tender: { type: String, enum: ['cash', 'offline_upi'], required: true },
  reference: String,
  returnedAt: Date,
  returnedBy: { type: mongoose.Schema.Types.ObjectId },
  returnedToStock: Boolean,
  returnNote: { type: String, maxlength: 500 },
  refundReference: String,
  actor: { type: mongoose.Schema.Types.ObjectId, required: true },
  idempotencyKey: { type: String, required: true, select: false },
  fingerprint: { type: String, required: true, select: false },
}, { timestamps: true });

schema.index({ actor: 1, idempotencyKey: 1 }, { unique: true });
schema.index({ reference: 1 }, { unique: true, partialFilterExpression: { reference: { $type: 'string' } } });
schema.index({ refundReference: 1 }, { unique: true, partialFilterExpression: { refundReference: { $type: 'string' } } });
schema.index({ createdAt: -1 });
schema.index({ returnedAt: 1 });
schema.set('toJSON', { transform(_doc, output) {
  delete output.idempotencyKey;
  delete output.fingerprint;
  return output;
} });

module.exports = mongoose.model('PosSale', schema);
