const { issueSession } = require('../utils/authSession');
const Customer = require('../models/Customer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { issueOtp, matchesOtp } = require('../utils/otp');
const { sendOtpEmail, sendWelcomeEmail } = require('../utils/emailService');

const validPhone = phone => typeof phone === 'string' && /^\d{10}$/.test(phone);
const validEmail = email => typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPassword = password => typeof password === 'string' && password.length >= 6 && Buffer.byteLength(password) <= 72;
const authError = (res, error) => {
  console.error('Customer authentication failed:', error.name);
  return res.status(500).json({ success: false, message: 'Request complete nahi hui. Dobara try karo.' });
};

const genToken = customer =>
  jwt.sign({ id: customer._id, role: 'customer', version: customer.sessionVersion }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

exports.register = async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || !validPhone(phone) ||
        !validEmail(email) || !validPassword(password)) {
      return res.status(400).json({ success: false, message: 'Valid name, phone, email aur password daalo' });
    }
    let customer = await Customer.findOne({ $or: [{ phone }, { email }] });
    if (customer) {
      if (customer.isEmailVerified || customer.email !== email || customer.phone !== phone ||
          !(await customer.matchPassword(password))) {
        return res.status(409).json({ success: false, message: 'In details se registration available nahi hai' });
      }
    } else {
      customer = await Customer.create({ name: name.trim(), phone, email, password, isEmailVerified: false });
    }

    const otp = issueOtp(customer.id, 'registration');
    const pending = await Customer.updateOne({ _id: customer.id, isEmailVerified: false }, {
      $set: { regOtp: otp.hash, regOtpExpiry: otp.expiry }
    });
    if (!pending.matchedCount) return res.status(409).json({ success: false, message: 'Account already verified' });
    await sendOtpEmail(email, otp.code, customer.name);
    return res.json({ success: true, message: 'Verification code email par bheja gaya', customerId: customer.id });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'In details se registration available nahi hai' });
    return authError(res, error);
  }
};

exports.verifyRegOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Valid email daalo' });
    const pending = await Customer.findOne({ email: email.toLowerCase(), isEmailVerified: false })
      .select('+regOtp +regOtpExpiry');
    if (!pending || !matchesOtp(pending.id, 'registration', otp, pending.regOtp, pending.regOtpExpiry)) {
      return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    }
    const customer = await Customer.findOneAndUpdate(
      { _id: pending.id, isEmailVerified: false, regOtp: pending.regOtp, regOtpExpiry: { $gt: new Date() } },
      { $set: { isEmailVerified: true }, $unset: { regOtp: 1, regOtpExpiry: 1 } },
      { returnDocument: 'after' }
    );
    if (!customer) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    sendWelcomeEmail(customer.email, customer.name);
    return res.json({
      success: true,
      ...issueSession(res, 'customer', genToken(customer)),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: 0 }
    });
  } catch (error) { return authError(res, error); }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!validPhone(phone) || typeof password !== 'string' || Buffer.byteLength(password) > 72)
      return res.status(400).json({ success: false, message: 'Phone aur password dalo' });
    const customer = await Customer.findOne({ phone });
    if (!customer || !(await customer.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Phone ya password galat hai' });
    if (customer.isEmailVerified === false)
      return res.status(403).json({ success: false, message: 'Email verify nahi hui — pehle OTP verify karo', notVerified: true });
    if (customer.isBlocked)
      return res.status(403).json({ success: false, message: `Account block hai: ${customer.blockReason}` });
    customer.lastLogin = Date.now();
    await customer.save({ validateBeforeSave: false });
    res.json({
      success: true,
      ...issueSession(res, 'customer', genToken(customer)),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: customer.loyaltyPoints, totalOrders: customer.totalOrders }
    });
  } catch (err) { return authError(res, err); }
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
    if (email !== undefined && (typeof email !== 'string' || email.trim().toLowerCase() !== (req.customer.email || ''))) {
      return res.status(400).json({ success: false, message: 'For an email change, contact support so the new address can be verified.' });
    }
    if (typeof name !== 'string' || !name.trim() || name.length > 120) {
      return res.status(400).json({ success: false, message: 'Valid name daalo' });
    }
    const customer = await Customer.findByIdAndUpdate(req.customer._id, { name: name.trim() }, { returnDocument: 'after' }).select('-password');
    res.json({ success: true, customer });
  } catch (err) { return authError(res, err); }
};

// CHANGE PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || !validPassword(newPassword)) {
      return res.status(400).json({ success: false, message: 'Valid current aur new password daalo' });
    }
    const customer = await Customer.findById(req.customer._id);
    if (!(await customer.matchPassword(currentPassword)))
      return res.status(400).json({ success: false, message: 'Current password galat hai' });
    const password = await bcrypt.hash(newPassword, 12);
    const changed = await Customer.updateOne({ _id: customer.id, password: customer.password }, {
      $set: { password }, $inc: { sessionVersion: 1 }, $unset: { resetOtp: 1, resetOtpExpiry: 1 }
    });
    if (!changed.modifiedCount) return res.status(409).json({ success: false, message: 'Password changed. Dobara login karo.' });
    res.json({ success: true, message: 'Password change ho gaya' });
  } catch (err) { return authError(res, err); }
};

// ADD ADDRESS
exports.addAddress = async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer._id);
    if (req.body.isDefault) customer.addresses.forEach(a => (a.isDefault = false));
    customer.addresses.push(req.body);
    await customer.save();
    res.json({ success: true, addresses: customer.addresses });
  } catch (err) { return authError(res, err); }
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
  } catch (err) { return authError(res, err); }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!validPhone(phone)) return res.status(400).json({ success: false, message: 'Valid phone number daalo' });
    const customer = await Customer.findOne({ phone, isEmailVerified: true, isActive: true, isBlocked: false });
    if (customer?.email) {
      const otp = issueOtp(customer.id, 'customer-reset');
      await Customer.updateOne({ _id: customer.id }, { $set: { resetOtp: otp.hash, resetOtpExpiry: otp.expiry } });
      await sendOtpEmail(customer.email, otp.code, customer.name).catch(() => console.error('Customer reset email delivery failed'));
    }
    return res.json({ success: true, message: 'Agar account eligible hai, OTP registered email par bheja gaya hai.' });
  } catch (error) { return authError(res, error); }
};

async function findResetCustomer(phone, otp) {
  if (!validPhone(phone)) return null;
  const customer = await Customer.findOne({ phone, isEmailVerified: true, isActive: true, isBlocked: false })
    .select('+resetOtp +resetOtpExpiry');
  return customer && matchesOtp(customer.id, 'customer-reset', otp, customer.resetOtp, customer.resetOtpExpiry) ? customer : null;
}

exports.verifyOtp = async (req, res) => {
  try {
    const customer = await findResetCustomer(req.body.phone, req.body.otp);
    if (!customer) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    return res.json({ success: true, message: 'OTP sahi hai!' });
  } catch (error) { return authError(res, error); }
};

exports.resetPassword = async (req, res) => {
  try {
    const { phone, otp, newPassword } = req.body;
    if (!validPassword(newPassword)) return res.status(400).json({ success: false, message: 'Valid new password daalo' });
    const customer = await findResetCustomer(phone, otp);
    if (!customer) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    const password = await bcrypt.hash(newPassword, 12);
    const result = await Customer.updateOne(
      { _id: customer.id, resetOtp: customer.resetOtp, resetOtpExpiry: { $gt: new Date() } },
      { $set: { password }, $unset: { resetOtp: 1, resetOtpExpiry: 1 }, $inc: { sessionVersion: 1 } }
    );
    if (!result.modifiedCount) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    return res.json({ success: true, message: 'Password reset ho gaya! Ab login karo.' });
  } catch (error) { return authError(res, error); }
};
