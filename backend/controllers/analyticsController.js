const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { Notification } = require('../models/Others');

// DASHBOARD STATS
exports.getDashboard = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);

    const [todayOrders, weekOrders, totalOrders,
      todayRevArr, weekRevArr, totalRevArr,
      totalProducts, lowStock, outOfStock,
      totalCustomers, blockedCustomers, pendingOrders,
      unreadNotifs] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.countDocuments({ createdAt: { $gte: weekAgo } }),
      Order.countDocuments(),
      Order.aggregate([{ $match: { paymentStatus: 'paid', orderStatus: 'delivered', deliveredAt: { $gte: today } } }, { $group: { _id: null, t: { $sum: '$totalAmount' } } }]),
      Order.aggregate([{ $match: { paymentStatus: 'paid', orderStatus: 'delivered', deliveredAt: { $gte: weekAgo } } }, { $group: { _id: null, t: { $sum: '$totalAmount' } } }]),
      Order.aggregate([{ $match: { paymentStatus: 'paid', orderStatus: 'delivered' } }, { $group: { _id: null, t: { $sum: '$totalAmount' } } }]),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ $expr: { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$stockThreshold'] }] }, isActive: true }),
      Product.countDocuments({ stock: 0, isActive: true }),
      Customer.countDocuments(),
      Customer.countDocuments({ isBlocked: true }),
      Order.countDocuments({ orderStatus: { $in: ['placed', 'confirmed', 'packing'] } }),
      Notification.countDocuments({ isRead: false })
    ]);

    res.json({
      success: true, stats: {
        todayOrders, weekOrders, totalOrders,
        todayRevenue: todayRevArr[0]?.t || 0,
        weekRevenue: weekRevArr[0]?.t || 0,
        totalRevenue: totalRevArr[0]?.t || 0,
        totalProducts, lowStock, outOfStock,
        totalCustomers, blockedCustomers, pendingOrders, unreadNotifs
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// REVENUE CHART
exports.getRevenueChart = async (req, res) => {
  try {
    const days = Math.min(90, Math.max(1, Math.floor(Number(req.query.days) || 7)));
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const start = new Date(); start.setDate(start.getDate() - i); start.setHours(0, 0, 0, 0);
      const end = new Date(start); end.setHours(23, 59, 59, 999);
      const data = await Order.aggregate([
        { $match: { paymentStatus: 'paid', orderStatus: 'delivered', deliveredAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } }
      ]);
      result.push({ date: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), revenue: data[0]?.revenue || 0, orders: data[0]?.orders || 0 });
    }
    res.json({ success: true, chart: result });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// TOP PRODUCTS
exports.getTopProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ sold: -1 }).limit(10)
      .select('name images sold stock price ratings category badge');
    res.json({ success: true, products });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// CATEGORY SALES
exports.getCategorySales = async (req, res) => {
  try {
    const data = await Order.aggregate([
      { $match: { paymentStatus: 'paid', orderStatus: 'delivered' } },
      { $unwind: '$items' },
      { $group: { _id: '$items.category', totalSold: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { revenue: -1 } }
    ]);
    res.json({ success: true, categories: data });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// STOCK ANALYSIS
exports.getStockAnalysis = async (req, res) => {
  try {
    const all = await Product.find({ isActive: true }).select('name category stock stockThreshold sold images price badge');
    const outOfStock = all.filter(p => p.stock === 0);
    const lowStock = all.filter(p => p.stock > 0 && p.stock <= p.stockThreshold);
    const healthy = all.filter(p => p.stock > p.stockThreshold);
    const suggestions = [];
    outOfStock.forEach(p => suggestions.push({ type: 'critical', message: `"${p.name}" KHATAM! Abhi restock karo (${p.sold} baar bika)`, productId: p._id }));
    lowStock.forEach(p => suggestions.push({ type: 'warning', message: `"${p.name}" sirf ${p.stock} bacha (limit: ${p.stockThreshold})`, productId: p._id }));
    all.filter(p => p.sold > 15 && p.stock < 15 && !outOfStock.find(o => o._id.equals(p._id)))
      .forEach(p => suggestions.push({ type: 'info', message: `"${p.name}" tezi se bik raha hai, stock dhyan rakho`, productId: p._id }));
    res.json({ success: true, outOfStock, lowStock, healthy, suggestions, summary: { total: all.length, outOfStockCount: outOfStock.length, lowStockCount: lowStock.length, healthyCount: healthy.length } });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// ALL CUSTOMERS
exports.getCustomers = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    let query = {};
    if (search) query.$or = [{ name: new RegExp(search, 'i') }, { phone: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    if (status === 'blocked') query.isBlocked = true;
    if (status === 'active') query.isBlocked = false;
    const total = await Customer.countDocuments(query);
    const customers = await Customer.find(query).select('name phone email isBlocked blockReason blockedAt totalOrders totalSpent loyaltyPoints penalties createdAt lastLogin').sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, customers, total, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// CUSTOMER DETAIL
exports.getCustomerDetail = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id).select('name phone email isBlocked blockReason blockedAt totalOrders totalSpent loyaltyPoints penalties createdAt lastLogin').populate('wishlist', 'name images price');
    if (!customer) return res.status(404).json({ success: false, message: 'Customer nahi mila' });
    const orders = await Order.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, customer, orders });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// BLOCK CUSTOMER
exports.blockCustomer = async (req, res) => {
  try {
    const { reason } = req.body;
    if (typeof reason !== 'string' || !reason.trim() || reason.length > 1000) return res.status(400).json({ success: false, message: 'Block reason batao' });
    const customer = await Customer.findByIdAndUpdate(req.params.id,
      { $set: { isBlocked: true, blockReason: reason.trim(), blockedAt: Date.now() }, $inc: { sessionVersion: 1 } },
      { returnDocument: 'after' }).select('name phone email isBlocked blockReason blockedAt totalOrders totalSpent loyaltyPoints penalties createdAt lastLogin');
    if (!customer) return res.status(404).json({ success: false, message: 'Customer unavailable' });
    res.json({ success: true, message: `${customer.name} block ho gaya`, customer });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// UNBLOCK
exports.unblockCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id,
      { isBlocked: false, blockReason: '', blockedAt: null },
      { returnDocument: 'after' }).select('name phone email isBlocked blockReason blockedAt totalOrders totalSpent loyaltyPoints penalties createdAt lastLogin');
    if (!customer) return res.status(404).json({ success: false, message: 'Customer unavailable' });
    res.json({ success: true, message: `${customer.name} unblock ho gaya`, customer });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// ISSUE PENALTY
exports.issuePenalty = async (req, res) => {
  try {
    const { amount, reason } = req.body;
    if (!amount || !reason) return res.status(400).json({ success: false, message: 'Amount aur reason dono dalo' });
    const customer = await Customer.findById(req.params.id);
    customer.penalties.push({ amount: Number(amount), reason });
    await customer.save();
    res.json({ success: true, message: `₹${amount} penalty issue ho gaya` });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// NOTIFICATIONS
exports.getNotifications = async (req, res) => {
  try {
    const { unreadOnly, page = 1, limit = 30 } = req.query;
    let query = {};
    if (unreadOnly === 'true') query.isRead = false;
    const total = await Notification.countDocuments(query);
    const notifications = await Notification.find(query).sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit));
    const unreadCount = await Notification.countDocuments({ isRead: false });
    res.json({ success: true, notifications, total, unreadCount });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

exports.markNotifRead = async (req, res) => {
  try {
    if (req.params.id === 'all') await Notification.updateMany({}, { isRead: true });
    else await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};
