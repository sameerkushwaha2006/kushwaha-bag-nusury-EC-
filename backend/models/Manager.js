const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { managerPermissions } = require('../utils/employeePermissions');

const managerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  activationDigest: { type: String, select: false },
  activationExpiry: Date,
  sessionVersion: { type: Number, default: 0 },
  permissions: {
    type: new mongoose.Schema(Object.fromEntries(managerPermissions.map(key => [key, Boolean])), { _id: false }),
    default: undefined,
  },
  couponLimits: {
    type: new mongoose.Schema({
      maxAmount: { type: Number, min: 0, required: true },
      maxPercent: { type: Number, min: 0, max: 100, required: true },
    }, { _id: false }),
    default: undefined,
  },
  role: { type: String, default: 'manager' },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date }
}, { timestamps: true });

managerSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

managerSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('Manager', managerSchema);
