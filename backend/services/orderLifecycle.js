const mongoose = require('mongoose');
const Order = require('../models/Order');
const { moveStock } = require('./stockLedger');
const Customer = require('../models/Customer');

const nextStatus = { placed: 'confirmed', confirmed: 'packing', packing: 'shipped', shipped: 'out_for_delivery', out_for_delivery: 'delivered' };
function fail(status, message) { throw Object.assign(new Error(message), { status }); }

async function transitionOrder(id, status, actor, note = '', customerId, collected = false, collectedMethod = 'cash') {
  if (!mongoose.isObjectIdOrHexString(id)) fail(404, 'Order unavailable');
  if (typeof note !== 'string' || note.length > 2000) fail(400, 'Invalid note');
  if (!['cash', 'offline_upi'].includes(collectedMethod)) fail(400, 'Invalid collection method');
  return mongoose.connection.transaction(async session => {
    const query = customerId ? { _id: id, customer: customerId } : { _id: id };
    const order = await Order.findOne(query).session(session);
    if (!order) fail(404, 'Order unavailable');
    if (order.orderStatus === status) return { order, changed: false };
    if (status === 'cancelled') {
      if (!['placed', 'confirmed'].includes(order.orderStatus)) fail(409, 'Cannot cancel this order');
      for (const line of order.items) {
        if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) fail(409, 'Historical order needs inventory review');
        await moveStock(session, line.product, line.quantity, { kind: 'online_cancel', order: order.id, actor: customerId, batches: line.batches });
      }
      await Customer.updateOne({ _id: order.customer }, { $inc: { totalOrders: -1, totalSpent: -order.totalAmount, loyaltyPoints: -Math.floor(order.totalAmount / 10) } }, { session });
      order.cancelledAt = new Date();
      order.cancelReason = note;
    } else {
      if (order.paymentMethod === 'razorpay_test' && order.paymentStatus !== 'paid') fail(409, 'Online payment must be verified first');
      const next = order.fulfillment === 'pickup' && order.orderStatus === 'packing' ? 'ready_for_pickup'
        : order.fulfillment === 'pickup' && order.orderStatus === 'ready_for_pickup' ? 'delivered'
        : nextStatus[order.orderStatus];
      if (customerId || next !== status) fail(409, 'Invalid order transition');
      if (status === 'delivered') {
        order.deliveredAt = new Date();
        if (order.paymentMethod === 'cod' && collected === true) {
          order.paymentStatus = 'paid';
          order.collectedAt = order.deliveredAt;
          order.collectedMethod = collectedMethod;
        }
      }
    }
    order.orderStatus = status;
    order.statusHistory.push({ status, note, updatedBy: actor });
    await order.save({ session });
    return { order, changed: true };
  });
}

module.exports = { transitionOrder };
