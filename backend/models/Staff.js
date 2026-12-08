const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const staffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  resetOtp: { type: String },
  resetOtpExpiry: { type: Date },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  activationDigest: { type: String, select: false },
  activationExpiry: Date,
  sessionVersion: { type: Number, default: 0 },
  role: { type: String, default: 'staff' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Manager' },

  permissions: {
    manageProducts: { type: Boolean, default: true },
    manageOrders: { type: Boolean, default: true },
    manageStock: { type: Boolean, default: true },
    manageCoupons: { type: Boolean, default: false }
  },

  plantDoctor: { type: Boolean, default: false },
  plantDoctorChangedBy: { type: mongoose.Schema.Types.ObjectId, select: false },
  plantDoctorChangedAt: { type: Date, select: false },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date }
}, { timestamps: true, optimisticConcurrency: true });

staffSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

staffSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Staff', staffSchema);