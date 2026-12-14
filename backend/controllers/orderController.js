const { readPagination } = require('../utils/pagination');
const { isObjectIdOrHexString } = require('mongoose');
const { transitionOrder } = require('../services/orderLifecycle');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { Coupon, Notification } = require('../models/Others');
const { checkStockAlerts } = require('../utils/stockChecker');
const { sendOrderPlacedEmail, sendOrderDeliveredEmail, sendPickupStatusEmail } = require('../utils/emailService');

const { checkout } = require('../services/checkout');

exports.placeOrder = async (req, res) => {
  try {
    const { order, created } = await checkout(req.customer, req.body, req.get('Idempotency-Key'));
    if (created) {
      checkStockAlerts();
      if (order.paymentMethod === 'razorpay_test') return res.status(201).json({ success: true, order });
      if (order.fulfillment === 'pickup') sendPickupStatusEmail(order, req.customer.email);
      else sendOrderPlacedEmail(order, req.customer.email, req.customer.name);
    }
    res.status(created ? 201 : 200).json({ success: true, order });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Checkout unavailable' });
  }
};

// CUSTOMER: My orders
exports.getMyOrders = async (req, res) => {
  try {
    const { offset, limit } = readPagination(req.query, 10, 100);
    const total = await Order.countDocuments({ customer: req.customer._id });
    const orders = await Order.find({ customer: req.customer._id })
      .sort({ createdAt: -1 }).skip(offset).limit(limit);
    res.json({ success: true, orders, total });
  } catch (err) { res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Request could not be completed' }); }
};

// CUSTOMER: Single order
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer', 'name phone');
    if (!order) return res.status(404).json({ success: false, message: 'Order nahi mila' });
    if (order.customer._id.toString() !== req.customer._id.toString())
      return res.status(403).json({ success: false, message: 'Access nahi hai' });
    res.json({ success: true, order });
  } catch (err) { res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Request could not be completed' }); }
};

// CUSTOMER: Cancel order
exports.cancelOrder = async (req, res) => {
  try {
    const { order } = await transitionOrder(req.params.id, 'cancelled', req.customer.name, req.body.reason, req.customer._id);
    res.json({ success: true, order });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Cancellation unavailable' });
  }
};

// STAFF/MANAGER: All orders
exports.getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;
    const { offset, limit } = readPagination(req.query, 20, 200);
    if (search !== undefined && (typeof search !== 'string' || search.length > 64))
      return res.status(400).json({ success: false, message: 'Enter an order number up to 64 characters' });
    let query = {};
    if (status) query.orderStatus = status;
    if (search?.trim()) query.orderNumber = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query).sort({ createdAt: -1 })
      .skip(offset).limit(limit)
      .populate('customer', 'name phone email isBlocked');
    res.json({ success: true, orders, total, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Request could not be completed' }); }
};

// STAFF: Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const { order, changed } = await transitionOrder(req.params.id, status, (req.staff || req.manager || req.owner).name, note, undefined, req.body.collected === true, req.body.collectedMethod);
    if (changed && ['delivered', 'ready_for_pickup'].includes(status)) {
      const customer = await Customer.findById(order.customer).select('email name');
      if (customer && order.fulfillment === 'pickup') sendPickupStatusEmail(order, customer.email);
      else if (customer) sendOrderDeliveredEmail(order, customer.email, customer.name);
    }
    res.json({ success: true, order });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Order update unavailable' });
  }
};


exports.requestReturn = async (req, res, next) => {
  const { reason } = req.body || {};
  if (!isObjectIdOrHexString(req.params.id)) return res.status(404).json({ success: false, message: 'Order unavailable' });
  if (typeof reason !== 'string' || !reason.trim() || reason.length > 1000)
    return res.status(400).json({ success: false, message: 'Enter a reason for the request' });
  try {
    const target = { _id: req.params.id, customer: req.customer._id };
    const existing = await Order.findOne(target).select('orderStatus returnRequest').lean();
    if (!existing) return res.status(404).json({ success: false, message: 'Order unavailable' });
    if (existing.orderStatus !== 'delivered') return res.status(409).json({ success: false, message: 'The order must be received first' });
    if (existing.returnRequest?.status) return res.json({ success: true, returnRequest: existing.returnRequest });
    const returnRequest = { reason: reason.trim(), requestedAt: new Date(), status: 'requested' };
    const order = await Order.findOneAndUpdate({ ...target, orderStatus: 'delivered', 'returnRequest.status': null },
      { $set: { returnRequest } }, { returnDocument: 'after' });
    if (!order) return res.status(409).json({ success: false, message: 'Order changed. Reload and try again.' });
    res.status(201).json({ success: true, returnRequest: order.returnRequest });
  } catch (err) { next(err); }
};
