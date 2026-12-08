const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nameHindi: { type: String, trim: true, default: '' },
  sku: { type: String, trim: true, uppercase: true, maxlength: 64 },
  variantOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', immutable: true, index: true },
  variantLabel: { type: String, trim: true, maxlength: 80 },
  stockUnit: { type: String, enum: ['piece', 'pot', 'pack', 'bag', 'g'], default: 'piece' },
  botanicalName: { type: String, trim: true, maxlength: 120 },
  category: { type: String, required: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, maxlength: 64 },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  purchaseCost: { type: Number, min: 0, select: false },
  discountPrice: { type: Number, min: 0, default: 0 },
  images: [{ type: String }],

  batchTracked: { type: Boolean, default: false, immutable: true },
  stock: { type: Number, required: true, default: 0, min: 0 },
  stockThreshold: { type: Number, min: 0, default: 10 },
  sold: { type: Number, default: 0 },

  ratings: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },

  careTips: {
    sunlight: { type: String, default: '' },
    water: { type: String, default: '' },
    soil: { type: String, default: '' },
    fertilizer: { type: String, default: '' },
    temperature: { type: String, default: '' },
    maintenance: { type: String, trim: true, maxlength: 500 }
  },

  specifications: {
    height: { type: String, default: '' },
    potSize: { type: String, default: '' },
    colour: { type: String, trim: true, maxlength: 80 },
    material: { type: String, trim: true, maxlength: 80 },
    weight: { type: String, trim: true, maxlength: 80 },
    season: { type: String, trim: true, maxlength: 80 },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' }
  },

  tags: [String],
  badge: { type: String, enum: ['new', 'bestseller', 'offer', 'limited', 'trending', ''], default: '' },
  pickupOnly: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },

  archivedAt: Date,
  lowStockNotified: { type: Boolean, default: false },
  outOfStockNotified: { type: Boolean, default: false }
}, { timestamps: true });

productSchema.index({ sku: 1 }, { unique: true, partialFilterExpression: { sku: { $type: 'string' } } });

productSchema.index({ name: 'text', nameHindi: 'text', tags: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
