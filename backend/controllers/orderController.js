const { createHash } = require('node:crypto');
const { allocateSaleStock, inventoryRevision, batchQuantityChanges } = require('../utils/stockBatches');
const { runOrderWrite } = require('../utils/orderTransaction');
const { bookingCapacity, createBookedOrder } = require('../utils/deliveryBooking');
const { deliveryQuote } = require('../utils/delivery');
const { normalizeCheckoutItems } = require('../utils/checkoutItems');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { Coupon, Notification } = require('../models/Others');
const { checkStockAlerts } = require('../utils/stockChecker');

class OrderError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function orderFailure(res, error) {
  if (error instanceof OrderError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 11000 && error.keyPattern?.deliverySeat) {
    return res.status(409).json({ success: false, message: 'Delivery slot changed. Refresh to see available slots.' });
  }
  console.error('Order write failed:', error.name);
  return res.status(500).json({ success: false, message: 'Order request failed. Dobara try karo.' });
}

async function restoreStock(items, session = null) {
  if (!items.length) return;
  const operations = items.map(item => {
    const { increments, arrayFilters } = batchQuantityChanges(item.batchAllocations, 1);
    return { updateOne: {
      filter: { _id: item.product },
      update: { $inc: { stock: item.quantity, sold: -item.quantity, stockRevision: 1, ...increments } },
      ...(arrayFilters ? { arrayFilters } : {})
    } };
  });
  await Product.bulkWrite(operations, { session });
}

async function lookupCheckout(customer, request, session = null) {
  if (!request) return null;
  const order = await Order.findOne({ customer, checkoutKey: request.checkoutKey })
    .select('+checkoutFingerprint').session(session);
  if (order && order.checkoutFingerprint !== request.checkoutFingerprint) {
    throw new OrderError(409, 'Checkout request changed. Start a new checkout attempt.');
  }
  return order;
}

// CUSTOMER: Place order
async function persistOrder(req, session, checkout) {
  const reserved = [];
  let order;
  let redeemedCoupon;
  try {
    const previous = await lookupCheckout(req.customer._id, checkout, session);
    if (previous) return { order: previous, status: 200 };
    const { phone, deliveryAddress, deliverySlot, deliveryDate, couponCode, notes } = req.body;
    const items = normalizeCheckoutItems(req.body.items);
    if (!items) throw new OrderError(400, 'Cart items ya quantity galat hai');

    // Validate items + calculate subtotal
    let subtotal = 0;
    const orderItems = [];
    const revisions = new Map();
    for (const item of items) {
      const product = await Product.findById(item.product).select('+stockBatches +stockRevision').session(session);
      if (!product || !product.isActive)
        throw new OrderError(404, 'Product nahi mila');
      if (product.stock < item.quantity)
        throw new OrderError(409, `${product.name}: sirf ${product.stock} available hai`);
      const price = product.discountPrice > 0 ? product.discountPrice : product.price;
      subtotal += price * item.quantity;
      const batchAllocations = allocateSaleStock(product, item.quantity);
      if (!batchAllocations) throw new OrderError(409, 'Available batch stock changed. Refresh the cart.');
      revisions.set(product.id, inventoryRevision(product));
      orderItems.push({
        product: product._id, name: product.name, image: product.images[0] || '', price,
        quantity: item.quantity, category: product.category, batchAllocations
      });
    }

    const quote = deliveryQuote(deliveryAddress?.pincode, subtotal);
    if (!quote.serviceable || (deliverySlot && !quote.slots.includes(deliverySlot))) {
      throw new OrderError(400, 'Delivery PIN code ya slot available nahi hai');
    }

    // Apply coupon
    let discount = 0;
    let appliedCoupon = null;
    let appliedCouponId;
    if (couponCode) {
      if (typeof couponCode !== 'string') throw new OrderError(400, 'Invalid coupon');
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true }).session(session);
      if (coupon && coupon.usedCount < coupon.usageLimit && subtotal >= coupon.minOrderAmount) {
        if (!coupon.validUntil || coupon.validUntil > Date.now()) {
          discount = coupon.discountType === 'percentage'
            ? Math.min((subtotal * coupon.discountValue) / 100, coupon.maxDiscount || Infinity)
            : coupon.discountValue;
          discount = Math.min(subtotal, Math.max(0, discount));
          appliedCouponId = coupon._id;
          appliedCoupon = couponCode.toUpperCase();
        }
      }
    }

    const deliveryCharge = quote.charge;
    const totalAmount = subtotal - discount + deliveryCharge;

    const details = {
      ...checkout,
      customer: req.customer._id, items: orderItems, phone, deliveryAddress, deliverySlot,
      subtotal, deliveryCharge, discount, couponCode: appliedCoupon,
      totalAmount, paymentMethod: 'cod', notes,
      confirmationEmail: req.customer.email ? { nextAttemptAt: new Date() } : undefined,
      statusHistory: [{ status: 'placed', note: 'Order placed by customer', updatedBy: req.customer.name }]
    };
    for (const item of orderItems) {
      const { increments, arrayFilters } = batchQuantityChanges(item.batchAllocations, -1);
      const reservation = await Product.updateOne(
        {
          _id: item.product, isActive: true, stock: { $gte: item.quantity },
          stockRevision: revisions.get(String(item.product))
        },
        { $inc: { stock: -item.quantity, sold: item.quantity, stockRevision: 1, ...increments } },
        { session, ...(arrayFilters ? { arrayFilters } : {}) }
      );
      if (!reservation.modifiedCount) {
        throw new OrderError(409, `${item.name} ka stock change ho gaya. Cart refresh karo.`);
      }
      reserved.push(item);
    }

    if (appliedCouponId) {
      const coupon = await Coupon.updateOne({
        _id: appliedCouponId, isActive: true,
        $or: [{ validUntil: null }, { validUntil: { $gt: new Date() } }],
        $expr: { $lt: ['$usedCount', '$usageLimit'] }
      }, { $inc: { usedCount: 1 } }, { session });
      if (!coupon.modifiedCount) throw new OrderError(409, 'Coupon ab available nahi hai.');
      redeemedCoupon = appliedCouponId;
    }

    const bookingRequested = Boolean(deliveryDate || (bookingCapacity() && deliverySlot));
    order = bookingRequested ? await createBookedOrder({ ...details, deliveryDate }, session) : await new Order(details).save({ session });
    if (!order) throw new OrderError(409, 'Delivery slot unavailable. Choose a different date or time.');

    const updateCustomer = () => Customer.updateOne({ _id: req.customer._id }, {
      $inc: { totalOrders: 1, totalSpent: totalAmount, loyaltyPoints: Math.floor(totalAmount / 10) }
    }, { session });
    const notifyStaff = () => new Notification({
      type: 'new_order', title: '🛒 Naya Order!',
      message: `${req.customer.name} ne order diya - ₹${totalAmount}`,
      data: { orderId: order._id, orderNumber: order.orderNumber }, priority: 'medium'
    }).save({ session });
    if (session) {
      await updateCustomer();
      await notifyStaff();
    } else {
      const results = await Promise.allSettled([updateCustomer(), notifyStaff()]);
      if (results.some(result => result.status === 'rejected')) console.error('Order ancillary update failed:', order.id);
    }
    return { order, status: 201 };
  } catch (error) {
    if (!session && !order) {
      const rollback = [
        restoreStock(reserved),
        redeemedCoupon && Coupon.updateOne({ _id: redeemedCoupon }, { $inc: { usedCount: -1 } })
      ];
      const results = await Promise.allSettled(rollback);
      if (results.some(result => result.status === 'rejected')) console.error('Order reservation rollback failed');
    }
    throw error;
  }
}

exports.placeOrder = async (req, res) => {
  const checkoutKey = req.headers?.['idempotency-key'];
  if (checkoutKey !== undefined && (typeof checkoutKey !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(checkoutKey))) {
    return orderFailure(res, new OrderError(400, 'Invalid checkout request ID'));
  }
  const checkout = checkoutKey ? {
    checkoutKey,
    checkoutFingerprint: createHash('sha256').update(JSON.stringify(req.body || {})).digest('hex')
  } : undefined;

  try {
    const { order, status } = await runOrderWrite(session => persistOrder(req, session, checkout));
    if (status === 201) checkStockAlerts();
    return res.status(status).json({ success: true, order });
  } catch (error) {
    if (checkout && (error.code === 11000 || error instanceof OrderError)) {
      try {
        const existing = await lookupCheckout(req.customer._id, checkout);
        if (existing) return res.json({ success: true, order: existing });
      } catch (lookupError) { return orderFailure(res, lookupError); }
    }
    return orderFailure(res, error);
  }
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
    const cancelled = await runOrderWrite(async session => {
      const order = await Order.findOne({ _id: req.params.id, customer: req.customer._id }).session(session);
      if (!order) throw new OrderError(404, 'Order nahi mila');
      if (!['placed', 'confirmed'].includes(order.orderStatus)) {
        throw new OrderError(400, 'Ab cancel nahi ho sakta');
      }
      const reason = req.body.reason || 'Customer ne cancel kiya';
      const updated = await Order.findOneAndUpdate(
        { _id: order.id, orderStatus: order.orderStatus },
        {
          $set: { orderStatus: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
          $unset: { deliverySeat: 1 },
          $push: { statusHistory: { status: 'cancelled', note: reason, updatedBy: req.customer.name } }
        },
        { returnDocument: 'after', session }
      ).select('+items.batchAllocations');
      if (!updated) throw new OrderError(409, 'Order status changed. Refresh to see the result.');
      await restoreStock(updated.items, session);
      return updated;
    });
    return res.json({ success: true, message: 'Order cancel ho gaya', order: cancelled });
  } catch (error) { return orderFailure(res, error); }
};

// STAFF/MANAGER: All orders
exports.getAllOrders = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    let query = {};
    if (typeof status === 'string' && status) query.orderStatus = status;
    if (typeof search === 'string' && search) {
      const literal = search.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.orderNumber = new RegExp(literal, 'i');
    }
    const pageSize = Math.max(1, Math.min(200, Number.parseInt(limit, 10) || 20));
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const total = await Order.countDocuments(query);
    const list = Order.find(query).sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageSize).limit(pageSize);
    if (req.staff) {
      list.select('orderNumber customer items._id items.product items.name items.image items.price items.quantity items.category items.batchAllocations totalAmount orderStatus createdAt deliveryDate deliverySlot').lean();
    }
    const orders = await list.populate('customer', req.staff ? 'name phone' : 'name phone email isBlocked');
    res.json({ success: true, orders, total, pages: Math.ceil(total / pageSize) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!Order.schema.path('orderStatus').enumValues.includes(status)) throw new OrderError(400, 'Invalid order status');

    const order = await runOrderWrite(async session => {
      const current = await Order.findById(req.params.id).select('+items.batchAllocations').session(session);
      if (!current) throw new OrderError(404, 'Order nahi mila');
      if (current.orderStatus === status) return current;
      if (['cancelled', 'delivered'].includes(current.orderStatus)) {
        throw new OrderError(409, 'Closed orders cannot be reopened');
      }
      const update = {
        $set: { orderStatus: status },
        $push: { statusHistory: { status, note: note || '', updatedBy: req.staff.name } }
      };
      if (status === 'delivered') {
        update.$set.deliveredAt = new Date();
        update.$set.paymentStatus = 'paid';
        update.$set.deliveryEmail = { nextAttemptAt: new Date() };
      }
      if (status === 'cancelled') {
        update.$unset = { deliverySeat: 1 };
        update.$set.cancelledAt = new Date();
        update.$set.cancelReason = note || '';
      }
      const result = await Order.updateOne({ _id: current.id, orderStatus: current.orderStatus }, update, { runValidators: true, session });
      if (!result.modifiedCount) throw new OrderError(409, 'Order status changed. Refresh to see the result.');
      if (status === 'cancelled') await restoreStock(current.items, session);
      return current;
    });
    return res.json({ success: true, order: { _id: order._id, orderStatus: status } });
  } catch (error) { return orderFailure(res, error); }
};
exports.requestReturn = async (req, res, next) => {
  const reason = typeof req.body.reason === 'string' && req.body.reason.trim();
  if (!reason || reason.length > 500) return res.status(400).json({ message: 'Enter a return reason up to 500 characters' });
  try {
    const order = await Order.findOneAndUpdate({
      _id: req.params.id, customer: req.customer._id, orderStatus: 'delivered',
      'returnRequest.status': { $exists: false }
    }, { $set: { returnRequest: { reason, status: 'requested', requestedAt: new Date() } } }, { returnDocument: 'after' });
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
    }, { $set: updates }, { returnDocument: 'after' });
    if (!order) return res.status(409).json({ message: 'Return status has already changed' });
    res.json({ order });
  } catch (error) { next(error); }
};
