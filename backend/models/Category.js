const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  slug: { type: String, required: true, immutable: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  parent: { type: String, default: null, immutable: true, index: true },
  active: { type: Boolean, default: true },
  position: { type: Number, min: 0, max: 9999, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Category', schema);
