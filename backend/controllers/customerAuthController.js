const Customer = require('../models/Customer');
const jwt = require('jsonwebtoken');

const genToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// REGISTER
exports.register = async (req, res) => {
  try {
    const { name, phone, email, password } = req.body;
    if (!name || !phone || !password)
      return res.status(400).json({ success: false, message: 'Name, phone aur password zaruri hai' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password 6+ characters hona chahiye' });
    const exists = await Customer.findOne({ phone });
    if (exists)
      return res.status(400).json({ success: false, message: 'Yeh phone pehle se registered hai' });
    const customer = await Customer.create({ name, phone, email, password });
    res.status(201).json({
      success: true,
      token: genToken(customer._id, 'customer'),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: 0 }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password)
      return res.status(400).json({ success: false, message: 'Phone aur password dalo' });
    const customer = await Customer.findOne({ phone });
    if (!customer || !(await customer.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Phone ya password galat hai' });
    if (customer.isBlocked)
      return res.status(403).json({ success: false, message: `Account block hai: ${customer.blockReason}` });
    customer.lastLogin = Date.now();
    await customer.save({ validateBeforeSave: false });
    res.json({
      success: true,
      token: genToken(customer._id, 'customer'),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: customer.loyaltyPoints, totalOrders: customer.totalOrders }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET ME
exports.getMe = async (req, res) => {
  const customer = await Customer.findById(req.customer._id).select('-password').populate('wishlist', 'name images price discountPrice stock');
  res.json({ success: true, customer });
};

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const customer = await Customer.findByIdAndUpdate(req.customer._id, { name, email }, { new: true }).select('-password');
    res.json({ success: true, customer });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// CHANGE PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const customer = await Customer.findById(req.customer._id);
    if (!(await customer.matchPassword(currentPassword)))
      return res.status(400).json({ success: false, message: 'Current password galat hai' });
    customer.password = newPassword;
    await customer.save();
    res.json({ success: true, message: 'Password change ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ADD ADDRESS
exports.addAddress = async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer._id);
    if (req.body.isDefault) customer.addresses.forEach(a => (a.isDefault = false));
    customer.addresses.push(req.body);
    await customer.save();
    res.json({ success: true, addresses: customer.addresses });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// TOGGLE WISHLIST
exports.toggleWishlist = async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer._id);
    const idx = customer.wishlist.findIndex(id => id.toString() === req.params.productId);
    let added = false;
    if (idx > -1) customer.wishlist.splice(idx, 1);
    else { customer.wishlist.push(req.params.productId); added = true; }
    await customer.save();
    res.json({ success: true, added, wishlistCount: customer.wishlist.length });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
