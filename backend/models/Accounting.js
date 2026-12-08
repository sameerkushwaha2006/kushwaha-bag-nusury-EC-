const { Schema, model } = require('mongoose');

const supplier = new Schema({
  name: { type: String, required: true },
  phone: String,
  email: String,
  gstin: String,
  address: String,
  active: { type: Boolean, default: true },
}, { timestamps: true });

const purchase = new Schema({
  supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
  reference: { type: String, required: true },
  day: { type: String, required: true },
  description: String,
  subtotal: Number,
  tax: Number,
  total: Number,
  outstanding: Number,
  actor: Schema.Types.ObjectId,
  payments: [{ _id: false, key: String, amount: Number, method: String, reference: String, actor: Schema.Types.ObjectId, recordedAt: Date }],
}, { timestamps: true });
purchase.index({ supplier: 1, reference: 1 }, { unique: true });
purchase.index({ 'payments.recordedAt': 1 });
purchase.index({ outstanding: 1 });

const expense = new Schema({
  key: { type: String, required: true, unique: true },
  kind: String,
  description: String,
  reference: String,
  amount: Number,
  method: String,
  actor: Schema.Types.ObjectId,
  recordedAt: Date,
});
expense.index({ recordedAt: 1 });

const profile = new Schema({
  _id: String,
  legalName: String,
  gstin: String,
  address: String,
  stateCode: String,
  updatedBy: Schema.Types.ObjectId,
}, { timestamps: true });

module.exports = {
  Supplier: model('Supplier', supplier), Purchase: model('Purchase', purchase),
  Expense: model('Expense', expense), AccountingProfile: model('AccountingProfile', profile),
};
