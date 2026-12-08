const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  _id: String,
  sales: { type: Number, default: 0 },
  returns: { type: Number, default: 0 },
  cashPaise: { type: Number, default: 0 },
  upiPaise: { type: Number, default: 0 },
  countedCashPaise: Number,
  differencePaise: Number,
  note: { type: String, trim: true, maxlength: 500 },
  closedAt: Date,
  closedBy: { type: mongoose.Schema.Types.ObjectId },
}, { versionKey: false });

module.exports = mongoose.model('PosDay', schema);
