const Order = require('../models/Order');
const { deliveryQuote } = require('./delivery');

function bookingCapacity() {
  const capacity = Number(process.env.DELIVERY_SLOT_CAPACITY);
  return Number.isInteger(capacity) && capacity > 0 && capacity <= 100 ? capacity : 0;
}

function deliveryDates(now = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(now);
  const start = new Date(`${today}T00:00:00Z`);
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index + 1);
    return date.toISOString().slice(0, 10);
  });
}

async function bookingOptions(pincode, date) {
  const capacity = bookingCapacity();
  const dates = capacity ? deliveryDates() : [];
  const { slots } = deliveryQuote(pincode, 0);
  if (!dates.includes(date) || !slots.length) return { dates: slots.length ? dates : [], slots: [] };
  const counts = await Order.aggregate([
    { $match: { deliveryDate: date, deliverySeat: { $gte: 0, $lt: capacity } } },
    { $group: { _id: '$deliverySlot', count: { $sum: 1 } } }
  ]);
  const used = new Map(counts.map(row => [row._id, row.count]));
  return { dates, slots: slots.map(slot => ({ slot, available: (used.get(slot) || 0) < capacity })) };
}

async function createBookedOrder(details) {
  const capacity = bookingCapacity();
  const { deliveryDate, deliverySlot } = details;
  if (!capacity || !deliveryDates().includes(deliveryDate) || !deliverySlot) return null;

  await Order.init();
  const taken = await Order.find({ deliveryDate, deliverySlot, deliverySeat: { $exists: true } }).distinct('deliverySeat');
  const occupied = new Set(taken);
  // Seat assignment and order creation use the same unique index.
  const order = new Order(details);
  order.orderNumber = `KBN-${order.id.toUpperCase()}`;
  for (let seat = 0; seat < capacity; seat += 1) {
    if (occupied.has(seat)) continue;
    try {
      const booking = new Order({ ...details, _id: order._id, orderNumber: order.orderNumber, deliverySeat: seat });
      return await booking.save();
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.deliverySeat) throw error;
    }
  }
  return null;
}

module.exports = { bookingCapacity, bookingOptions, createBookedOrder, deliveryDates };
