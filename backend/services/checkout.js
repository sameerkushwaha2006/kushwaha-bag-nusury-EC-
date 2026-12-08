const mongoose = require('mongoose');
const { createHash } = require('node:crypto');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { Coupon, Notification } = require('../models/Others');

function reject(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

function cartLines(items) {
  if (!Array.isArray(items) || !items.length || items.length > 100) reject('Invalid cart');
  const lines = new Map();
  for (const item of items) {
    if (!item || typeof item.product !== 'string' || !mongoose.isObjectIdOrHexString(item.product) ||
        !Number.isSafeInteger(item.quantity) || item.quantity <= 0) reject('Invalid item or quantity');
    const id = item.product.toLowerCase();
    const quantity = (lines.get(id) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) reject('Invalid quantity');
    lines.set(id, quantity);
  }
  return [...lines].sort(([a], [b]) => a.localeCompare(b));
}

function discountPaise(coupon, subtotal, now = new Date()) {
  if (!coupon || !coupon.isActive || coupon.validFrom > now || (coupon.validUntil && coupon.validUntil <= now) ||
      coupon.usedCount >= coupon.usageLimit || subtotal < Math.round(coupon.minOrderAmount * 100)) reject('Coupon unavailable');
  const value = coupon.discountValue;
  if (!Number.isFinite(value) || value < 0 || (coupon.discountType === 'percentage' && value > 100)) reject('Invalid discount');
  const reduction = coupon.discountType === 'percentage' ? Math.round(subtotal * value / 100) : Math.round(value * 100);
  const cap = coupon.maxDiscount == null ? subtotal : Math.round(coupon.maxDiscount * 100);
  return Math.max(0, Math.min(subtotal, cap, reduction));
}

async function checkout(customer, input, key) {
  const lines = cartLines(input.items);
  if (key !== undefined && (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(key))) reject('Invalid checkout key');
  if (typeof input.phone !== 'string' || !/^\d{10}$/.test(input.phone)) reject('Invalid phone');
  const address = {};
  for (const field of ['name', 'street', 'city', 'state', 'pincode', 'landmark']) {
    const value = input.deliveryAddress?.[field] ?? '';
    if (typeof value !== 'string' || value.length > 500) reject('Invalid address');
    address[field] = value.trim();
  }
  if (!address.street || !address.city || !address.pincode) reject('Incomplete address');
  const code = input.couponCode ?? '';
  const notes = input.notes ?? '';
  if (typeof code !== 'string' || typeof notes !== 'string' || notes.length > 2000) reject('Invalid checkout details');
  const couponCode = code.trim().toUpperCase();
  const fingerprint = createHash('sha256').update(JSON.stringify([lines, address, input.phone, couponCode, notes])).digest('hex');
  async function previous(session) {
    if (!key) return null;
    const order = await Order.findOne({ customer: customer._id, checkoutKey: key }).session(session);
    if (order && order.checkoutFingerprint !== fingerprint) reject('Checkout key already used', 409);
    return order && { order, created: false };
  }
  try {
    return await mongoose.connection.transaction(async session => {
      const replay = await previous(session);
      if (replay) return replay;
      let subtotal = 0;
      const items = [];
      for (const [id, quantity] of lines) {
        const p = await Product.findOneAndUpdate({ _id: id, isActive: true, stock: { $gte: quantity } },
          { $inc: { stock: -quantity, sold: quantity } }, { session });
        if (!p) reject('Insufficient stock or unavailable product', 409);
        const price = p.discountPrice > 0 ? p.discountPrice : p.price;
        const paise = Math.round(price * 100);
        subtotal += paise * quantity;
        if (!Number.isSafeInteger(subtotal) || paise < 0) reject('Invalid item price');
        items.push({ product: p._id, name: p.name, sku: p.sku, variantLabel: p.variantLabel, stockUnit: p.stockUnit, image: p.images[0] || '', price: paise / 100, quantity, category: p.category });
      }
      let discount = 0;
      if (couponCode) {
        const coupon = await Coupon.findOne({ code: couponCode }).session(session);
        discount = discountPaise(coupon, subtotal);
        coupon.usedCount += 1;
        await coupon.save({ session });
      }
      const deliveryCharge = subtotal >= 50000 ? 0 : 50;
      const totalAmount = (subtotal - discount + deliveryCharge * 100) / 100;
      const order = new Order({ customer: customer._id, items, phone: input.phone, deliveryAddress: address,
        notes, couponCode, subtotal: subtotal / 100, discount: discount / 100, deliveryCharge, totalAmount,
        checkoutKey: key, checkoutFingerprint: key ? fingerprint : undefined,
        statusHistory: [{ status: 'placed', updatedBy: customer.name }] });
      await order.save({ session });
      await Customer.updateOne({ _id: customer._id }, { $inc: { totalOrders: 1, totalSpent: totalAmount, loyaltyPoints: Math.floor(totalAmount / 10) } }, { session });
      await Notification.create([{ type: 'new_order', title: 'New order', message: order.orderNumber,
        data: { orderId: order._id, orderNumber: order.orderNumber } }], { session });
      return { order, created: true };
    });
  } catch (error) {
    if (key && error.code === 11000) {
      const replay = await previous(null);
      if (replay) return replay;
    }
    throw error;
  }
}

module.exports = { checkout, discountPaise, cartLines };
