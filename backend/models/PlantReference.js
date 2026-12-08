const { Schema, model } = require('mongoose');

const schema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
  botanicalName: { type: String, required: true },
  light: { type: String, enum: ['shade', 'indirect', 'direct'], required: true },
  space: { type: String, enum: ['small', 'balcony', 'garden'], required: true },
  effort: { type: String, enum: ['low', 'regular'], required: true },
  active: { type: Boolean, default: true },
  descriptor: { type: [Number], select: false },
  verifiedBy: Schema.Types.ObjectId,
  verifiedAt: Date,
}, { timestamps: true });
schema.index({ active: 1, product: 1 });

module.exports = model('PlantReference', schema);
