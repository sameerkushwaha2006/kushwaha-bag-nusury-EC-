const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  _id: String,
  deliveryFee: { type: Number, default: 50 },
  freeDeliveryAt: { type: Number, default: 500 },
  pincodes: { type: [String], default: [] },
  pickupEnabled: { type: Boolean, default: false },
  pickupLocation: { type: String, default: '' },
}, { versionKey: false });

const DeliverySettings = mongoose.model('DeliverySettings', schema);
const defaults = Object.freeze({ deliveryFee: 50, freeDeliveryAt: 500, pincodes: [], pickupEnabled: false, pickupLocation: '' });

async function deliverySettings(session = null) {
  const config = await DeliverySettings.findById('store').select('-_id').session(session).lean();
  return config || defaults;
}

module.exports = { DeliverySettings, deliverySettings };
