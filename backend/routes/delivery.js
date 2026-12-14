const router = require('express').Router();
const { DeliverySettings, deliverySettings } = require('../models/DeliverySettings');
const { isRupeeAmount } = require('../utils/money');
const { ownerProtect } = require('./owner');

router.get('/', async (_req, res, next) => {
  try { res.json({ success: true, settings: await deliverySettings() }); }
  catch (err) { next(err); }
});

router.put('/', ownerProtect, async (req, res, next) => {
  const { deliveryFee, freeDeliveryAt, pincodes, pickupEnabled, pickupLocation } = req.body;
  if (!isRupeeAmount(deliveryFee) || !(freeDeliveryAt === null || isRupeeAmount(freeDeliveryAt)) ||
      !Array.isArray(pincodes) || pincodes.length > 300 ||
      pincodes.some(pin => typeof pin !== 'string' || !/^\d{6}$/.test(pin)) ||
      typeof pickupEnabled !== 'boolean' || typeof pickupLocation !== 'string' ||
      pickupLocation.length > 500 || (pickupEnabled && !pickupLocation.trim()))
    return res.status(400).json({ success: false, message: 'Check the delivery fees, pincodes and pickup address' });
  try {
    const settings = await DeliverySettings.findByIdAndUpdate('store', {
      deliveryFee, freeDeliveryAt, pincodes: [...new Set(pincodes)],
      pickupEnabled, pickupLocation: pickupLocation.trim(),
    }, { returnDocument: 'after', upsert: true, projection: { _id: 0 } });
    res.json({ success: true, settings });
  } catch (err) { next(err); }
});

module.exports = router;
