const mongoose = require('mongoose');
const { Schema } = mongoose;

const policy = {
  duration: { type: Number, required: true },
  travel: { type: Number, required: true },
  advancePercent: { type: Number, required: true },
};
const serviceSchema = new Schema({
  name: { type: String, required: true },
  consultationMode: { type: String, enum: ['phone', 'video', 'home'] },
  ...policy,
  active: { type: Boolean, default: true },
}, { timestamps: true });

const bookingSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, required: true, ref: 'Customer' },
  service: {
    _id: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    ...policy,
    consultationMode: { type: String, enum: ['phone', 'video', 'home'] },
  },
  location: { type: String, required: true },
  contact: { type: String, required: true },
  requirements: String,
  plantHistory: String,
  followUpFor: { type: Schema.Types.ObjectId, ref: 'MaliBooking' },
  verifiedCare: {
    diagnosis: String,
    treatment: String,
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
    verifiedAt: Date,
  },
  preferred: { type: Date, required: true },
  photo: { type: Buffer, select: false },
  hasPhoto: Boolean,
  status: {
    type: String,
    enum: ['requested', 'quoted', 'accepted', 'scheduled', 'completed', 'cancelled'],
    default: 'requested',
  },
  quote: {
    revision: String,
    start: Date,
    day: String,
    total: Number,
    advance: Number,
    notes: String,
    lineItems: { consultation: Number, treatment: Number, materials: Number },
  },
  payments: [{
    _id: false,
    kind: String,
    method: String,
    amount: Number,
    reference: String,
    recordedAt: Date,
    refundedAt: Date,
    recordedBy: Schema.Types.ObjectId,
  }],
  assignment: {
    staff: { type: Schema.Types.ObjectId, ref: 'Staff' },
    task: { type: Schema.Types.ObjectId, ref: 'WorkTask' },
    from: Date,
    until: Date,
  },
  invoice: { number: String, issuedAt: Date },
  feedback: { rating: Number, comment: String },
}, { timestamps: true });

bookingSchema.index({ 'payments.recordedAt': 1 });
bookingSchema.index({ 'payments.refundedAt': 1 });
bookingSchema.index({ customer: 1, _id: -1 });
bookingSchema.index({ 'assignment.staff': 1, 'quote.day': 1, status: 1, 'assignment.from': 1 });

const staffDaySchema = new Schema({ _id: String, revision: Number });
module.exports = {
  MaliService: mongoose.model('MaliService', serviceSchema),
  MaliBooking: mongoose.model('MaliBooking', bookingSchema),
  StaffDay: mongoose.model('StaffDay', staffDaySchema),
};
