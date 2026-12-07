const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nameHindi: { type: String, trim: true, default: '' },
  category: {
    type: String, required: true,
    enum: ['indoor', 'outdoor', 'medicinal', 'seasonal', 'flowering', 'fruit', 'vegetable', 'succulents', 'bonsai', 'herb']
  },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0, default: 0 },
  images: [{ type: String }],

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
    temperature: { type: String, default: '' }
  },

  specifications: {
    height: { type: String, default: '' },
    potSize: { type: String, default: '' },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' }
  },

  tags: [String],
  badge: { type: String, enum: ['new', 'bestseller', 'offer', 'limited', 'trending', ''], default: '' },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },

  archivedAt: Date,
  lowStockNotified: { type: Boolean, default: false },
  outOfStockNotified: { type: Boolean, default: false }
}, { timestamps: true });

productSchema.index({ name: 'text', nameHindi: 'text', tags: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
