const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const staffSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  resetOtp: { type: String, select: false },
  resetOtpExpiry: { type: Date, select: false },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'staff' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Manager' },

  permissions: {
    manageProducts: { type: Boolean, default: true },
    manageOrders: { type: Boolean, default: true },
    manageStock: { type: Boolean, default: true },
    manageCoupons: { type: Boolean, default: false }
  },

  isActive: { type: Boolean, default: true },
  sessionVersion: { type: Number, default: 0 },
  lastLogin: { type: Date }
}, { timestamps: true });

staffSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

staffSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Staff', staffSchema);