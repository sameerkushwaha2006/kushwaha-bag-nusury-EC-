const { Schema, model } = require('mongoose');

const projectSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  location: { type: String, required: true },
  contact: { type: String, required: true },
  requirements: { type: String, required: true },
  space: { type: String, required: true },
  gardenType: { type: String, required: true },
  plants: String,
  budget: Number,
  targetDate: String,
  photos: { type: [Buffer], select: false },
  photoCount: Number,
  status: {
    type: String,
    enum: ['requested', 'consultation', 'reviewed', 'quoted', 'approved', 'in_progress', 'completed'],
    default: 'requested',
  },
  consultation: { day: String, time: String, fee: Number, notes: String, review: String },
  quote: {
    version: String,
    scope: String,
    materials: Number,
    labour: Number,
    transport: Number,
    total: Number,
    advance: Number,
  },
  payments: [{
    _id: false, kind: String, method: String, amount: Number, reference: String, actor: Schema.Types.ObjectId, recordedAt: Date, refundedAt: Date,
  }],
  work: [{
    _id: false, task: { type: Schema.Types.ObjectId, ref: 'WorkTask' }, day: String,
    title: String, materials: String,
  }],
  updates: [{
    _id: false, message: String, recordedAt: Date, actor: Schema.Types.ObjectId,
  }],
  costs: [{
    _id: false, key: String, kind: String, amount: Number, reference: String, actor: Schema.Types.ObjectId, recordedAt: Date,
  }],
  invoice: { number: String, issuedAt: Date },
  history: [{ _id: false, action: String, actor: Schema.Types.ObjectId, recordedAt: Date }],
}, { timestamps: true });
projectSchema.index({ 'payments.recordedAt': 1 });
projectSchema.index({ 'payments.refundedAt': 1 });
projectSchema.index({ customer: 1, _id: -1 });
module.exports = model('GardenProject', projectSchema);
