const { Schema, model } = require('mongoose');

const schema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  key: { type: String, required: true },
  summary: String,
  question: String,
  assistantAnswer: { text: String, source: String, href: String },
  status: { type: String, enum: ['open', 'answered', 'resolved'], default: 'open' },
  messages: [{ role: String, actor: Schema.Types.ObjectId, text: String, time: Date }],
  lastReplyAt: Date,
  customerReadAt: Date,
  notices: [{ audience: String, state: String, message: Schema.Types.ObjectId, time: Date }],
}, { timestamps: true });

schema.index({ customer: 1, key: 1 }, { unique: true });
schema.index({ customer: 1, updatedAt: -1 });
schema.index({ status: 1, updatedAt: -1 });
module.exports = model('SupportTicket', schema);
