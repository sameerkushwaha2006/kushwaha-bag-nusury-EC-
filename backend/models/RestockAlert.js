const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, required: true },
  product: { type: mongoose.Schema.Types.ObjectId, required: true },
  claimedUntil: Date
}, { timestamps: true });

schema.index({ customer: 1, product: 1 }, { unique: true });

module.exports = mongoose.model('RestockAlert', schema);
