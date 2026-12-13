const { bookingCapacity, createBookedOrder } = require('../utils/deliveryBooking');
const { deliveryQuote } = require('../utils/delivery');
const { normalizeCheckoutItems } = require('../utils/checkoutItems');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { Coupon, Notification } = require('../models/Others');
const { checkStockAlerts } = require('../utils/stockChecker');
const { sendOrderPlacedEmail, sendOrderDeliveredEmail } = require('../utils/emailService');

// CUSTOMER: Place order
exports.placeOrder = async (req, res) => {
  try {
    const { phone, deliveryAddress, deliverySlot, deliveryDate, couponCode, notes } = req.body;
    const items = normalizeCheckoutItems(req.body.items);
    if (!items) return res.status(400).json({ success: false, message: 'Cart items ya quantity galat hai' });

    // Validate items + calculate subtotal
    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product || !product.isActive)
        return res.status(404).json({ success: false, message: `Product nahi mila` });
      if (product.stock < item.quantity)
        return res.status(400).json({ success: false, message: `${product.name}: sirf ${product.stock} available hai` });
      const price = product.discountPrice > 0 ? product.discountPrice : product.price;
      subtotal += price * item.quantity;
      orderItems.push({ product: product._id, name: product.name, image: product.images[0] || '', price, quantity: item.quantity, category: product.category });
    }

    const quote = deliveryQuote(deliveryAddress?.pincode, subtotal);
    if (!quote.serviceable || (deliverySlot && !quote.slots.includes(deliverySlot))) {
      return res.status(400).json({ success: false, message: 'Delivery PIN code ya slot available nahi hai' });
    }

    // Apply coupon
    let discount = 0;
    let appliedCoupon = null;
    let appliedCouponId;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon && coupon.usedCount < coupon.usageLimit && subtotal >= coupon.minOrderAmount) {
        if (!coupon.validUntil || coupon.validUntil > Date.now()) {
          discount = coupon.discountType === 'percentage'
            ? Math.min((subtotal * coupon.discountValue) / 100, coupon.maxDiscount || Infinity)
            : coupon.discountValue;
          appliedCouponId = coupon._id;
          appliedCoupon = couponCode.toUpperCase();
        }
      }
    }

    const deliveryCharge = quote.charge;
    const totalAmount = subtotal - discount + deliveryCharge;

    const details = {
      customer: req.customer._id, items: orderItems, phone, deliveryAddress, deliverySlot,
      subtotal, deliveryCharge, discount, couponCode: appliedCoupon,
      totalAmount, paymentMethod: 'cod', notes,
      statusHistory: [{ status: 'placed', note: 'Order placed by customer', updatedBy: req.customer.name }]
    };
    const bookingRequested = Boolean(deliveryDate || (bookingCapacity() && deliverySlot));
    const order = bookingRequested
      ? await createBookedOrder({ ...details, deliveryDate })
      : await Order.create(details);
    if (!order) return res.status(409).json({ success: false, message: 'Delivery slot unavailable. Choose a different date or time.' });
    if (appliedCouponId) await Coupon.findByIdAndUpdate(appliedCouponId, { $inc: { usedCount: 1 } });

    // Reduce stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity, sold: item.quantity } });
    }

    // Update customer stats
    await Customer.findByIdAndUpdate(req.customer._id, {
      $inc: { totalOrders: 1, totalSpent: totalAmount, loyaltyPoints: Math.floor(totalAmount / 10) }
    });

    // Notification
    await Notification.create({
      type: 'new_order', title: '🛒 Naya Order!',
      message: `${req.customer.name} ne order diya - ₹${totalAmount}`,
      data: { orderId: order._id, orderNumber: order.orderNumber }, priority: 'medium'
    });

    checkStockAlerts();
    sendOrderPlacedEmail(order, req.customer.email, req.customer.name);
    res.status(201).json({ success: true, order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// CUSTOMER: My orders
exports.getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const total = await Order.countDocuments({ customer: req.customer._id });
    const orders = await Order.find({ customer: req.customer._id })
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, orders, total });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// CUSTOMER: Single order
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer', 'name phone');
    if (!order) return res.status(404).json({ success: false, message: 'Order nahi mila' });
    if (order.customer._id.toString() !== req.customer._id.toString())
      return res.status(403).json({ success: false, message: 'Access nahi hai' });
    res.json({ success: true, order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// CUSTOMER: Cancel order
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.customer.toString() !== req.customer._id.toString())
      return res.status(404).json({ success: false, message: 'Order nahi mila' });
    if (!['placed', 'confirmed'].includes(order.orderStatus))
      return res.status(400).json({ success: false, message: 'Ab cancel nahi ho sakta' });
    order.orderStatus = 'cancelled';
    order.deliverySeat = undefined;
    order.cancelledAt = Date.now();
    order.cancelReason = req.body.reason || 'Customer ne cancel kiya';
    order.statusHistory.push({ status: 'cancelled', note: order.cancelReason, updatedBy: req.customer.name });
    await order.save();
    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity, sold: -item.quantity } });
    }
    res.json({ success: true, message: 'Order cancel ho gaya', order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF/MANAGER: All orders
exports.getAllOrders = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    let query = {};
    if (status) query.orderStatus = status;
    if (search) query.orderNumber = new RegExp(search, 'i');
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query).sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit))
      .populate('customer', 'name phone email isBlocked');
    res.json({ success: true, orders, total, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order nahi mila' });
    if (order.orderStatus === 'cancelled' && status !== 'cancelled') {
      return res.status(409).json({ success: false, message: 'Cancelled orders cannot be reopened' });
    }
    order.orderStatus = status;
    if (status === 'cancelled') order.deliverySeat = undefined;
    order.statusHistory.push({ status, note: note || '', updatedBy: req.staff.name });
    if (status === 'delivered') { order.deliveredAt = Date.now(); order.paymentStatus = 'paid'; }
    if (status === 'cancelled') { order.cancelledAt = Date.now(); order.cancelReason = note; }
    await order.save();
    if (status === 'delivered') {
      const customer = await require('../models/Customer').findById(order.customer).select('email name');
      if (customer) sendOrderDeliveredEmail(order, customer.email, customer.name);
    }
    res.json({ success: true, order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
exports.requestReturn = async (req, res, next) => {
  const reason = typeof req.body.reason === 'string' && req.body.reason.trim();
  if (!reason || reason.length > 500) return res.status(400).json({ message: 'Enter a return reason up to 500 characters' });
  try {
    const order = await Order.findOneAndUpdate({
      _id: req.params.id, customer: req.customer._id, orderStatus: 'delivered',
      'returnRequest.status': { $exists: false }
    }, { $set: { returnRequest: { reason, status: 'requested', requestedAt: new Date() } } }, { new: true });
    if (!order) return res.status(409).json({ message: 'Return unavailable for this order' });
    res.status(201).json({ order });
  } catch (error) { next(error); }
};

exports.reviewReturn = async (req, res, next) => {
  const { status } = req.body;
  const reference = typeof req.body.refundReference === 'string' && req.body.refundReference.trim();
  if (!['approved', 'rejected', 'refunded'].includes(status) ||
      (status === 'refunded' && (!reference || reference.length > 120))) {
    return res.status(400).json({ message: 'Invalid return decision or refund reference' });
  }
  const updates = { 'returnRequest.status': status, 'returnRequest.resolvedAt': new Date() };
  if (status === 'refunded') updates['returnRequest.refundReference'] = reference;
  try {
    const order = await Order.findOneAndUpdate({
      _id: req.params.id, 'returnRequest.status': status === 'refunded' ? 'approved' : 'requested'
    }, { $set: updates }, { new: true });
    if (!order) return res.status(409).json({ message: 'Return status has already changed' });
    res.json({ order });
  } catch (error) { next(error); }
};
