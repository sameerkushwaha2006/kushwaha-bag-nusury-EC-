const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  code: { type: String, required: true, immutable: true },
  expiresOn: { type: String, required: true, immutable: true },
  stock: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

schema.index({ product: 1, code: 1 }, { unique: true });
schema.index({ product: 1, expiresOn: 1 });
module.exports = mongoose.model('StockBatch', schema);
