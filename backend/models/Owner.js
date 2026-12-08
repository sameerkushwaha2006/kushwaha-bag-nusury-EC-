const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  password: { type: String, required: true, select: false },
  sessionVersion: { type: Number, default: 0, select: false },
  lastOtpStep: { type: Number, default: -1, select: false },
}, { timestamps: true });

schema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});
schema.methods.matchPassword = function (password) { return bcrypt.compare(password, this.password); };

module.exports = mongoose.model('Owner', schema);
