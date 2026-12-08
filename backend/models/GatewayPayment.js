const { Schema, model } = require('mongoose');

const paymentSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, required: true },
  subject: { type: Schema.Types.ObjectId, required: true },
  scope: { type: String, enum: ['order', 'booking', 'garden'], required: true },
  kind: { type: String, enum: ['order', 'advance', 'balance', 'consultation'], required: true },
  revision: { type: String, required: true },
  amount: { type: Number, required: true },
  providerOrder: String,
  providerPayment: String,
  state: { type: String, enum: ['pending', 'paid', 'review', 'refunded'], default: 'pending' },
  applied: { type: Boolean, default: false },
  reason: String,
  capturedAt: Date,
  refund: { id: String, status: String, requestedAt: Date, requestedBy: Schema.Types.ObjectId },
}, { timestamps: true });

paymentSchema.index({ scope: 1, subject: 1, kind: 1, revision: 1 }, { unique: true });
paymentSchema.index({ providerOrder: 1 }, { unique: true, partialFilterExpression: { providerOrder: { $type: 'string' } } });
paymentSchema.index({ providerPayment: 1 }, { unique: true, partialFilterExpression: { providerPayment: { $type: 'string' } } });
paymentSchema.index({ state: 1, updatedAt: -1 });
module.exports = model('GatewayPayment', paymentSchema);
