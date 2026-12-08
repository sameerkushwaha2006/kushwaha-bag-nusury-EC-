const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  kind: { type: String, required: true, enum: ['opening', 'online_sale', 'online_cancel', 'pos_sale', 'pos_return',
    'received', 'damaged', 'dead', 'expired', 'count_adjustment', 'return'] },
  batches: [{ _id: false, batch: mongoose.Schema.Types.ObjectId, quantity: Number }],
  delta: { type: Number, required: true },
  before: { type: Number, required: true },
  after: { type: Number, required: true },
  order: { type: mongoose.Schema.Types.ObjectId },
  actor: { type: mongoose.Schema.Types.ObjectId },
  note: { type: String, maxlength: 500 },
}, { timestamps: { createdAt: true, updatedAt: false } });

schema.index({ product: 1, createdAt: -1 });
schema.index({ order: 1 }, { sparse: true });
module.exports = mongoose.model('StockMovement', schema);
