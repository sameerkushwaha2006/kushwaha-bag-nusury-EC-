const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, sparse: true, lowercase: true, trim: true },
  isEmailVerified: { type: Boolean, default: false },
  regOtp: { type: String, select: false },
  regOtpExpiry: { type: Date, select: false },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, default: 'customer' },
  avatar: { type: String, default: '' },

  isBlocked: { type: Boolean, default: false },
  blockReason: { type: String, default: '' },
  blockedAt: { type: Date },

  addresses: [{
    label: { type: String, default: 'Home' },
    street: String,
    city: String,
    state: { type: String, default: 'Uttar Pradesh' },
    pincode: String,
    landmark: String,
    isDefault: { type: Boolean, default: false }
  }],

  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

  penalties: [{
    amount: Number,
    reason: String,
    status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    issuedAt: { type: Date, default: Date.now },
    paidAt: Date
  }],

  resetOtp: { type: String, select: false },
  resetOtpExpiry: { type: Date, select: false },

  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 0 },
  sessionVersion: { type: Number, default: 0 },
  lastLogin: { type: Date },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

customerSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

customerSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Customer', customerSchema);