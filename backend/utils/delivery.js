function deliveryQuote(pincode, subtotal) {
  const zones = (process.env.DELIVERY_PINCODES || '').split(',').map(value => value.trim()).filter(Boolean);
  const serviceable = typeof pincode === 'string' && /^[1-9]\d{5}$/.test(pincode) &&
    (!zones.length || zones.includes(pincode));
  const slots = (process.env.DELIVERY_SLOTS || '').split(',').map(value => value.trim()).filter(Boolean);
  const fees = Object.fromEntries((process.env.DELIVERY_PINCODE_FEES || '').split(',').map(entry => entry.trim().split(':')));
  const value = typeof pincode === 'string' ? fees[pincode] : undefined;
  const fee = typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : 50;
  return { serviceable, charge: subtotal >= 500 ? 0 : fee, slots: serviceable ? slots : [] };
}

module.exports = { deliveryQuote };
