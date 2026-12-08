const { hashOtp, otpMatches } = require('../utils/otp');
const Customer = require('../models/Customer');
const jwt = require('jsonwebtoken');

const genToken = (account, role) =>
  jwt.sign({ id: account._id, role, version: account.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// REGISTER
// Create or renew a pending registration before delivery.
exports.register = async (req, res) => {
  try {
    const { name, phone, email, password } = req.body;
    if (!name || !phone || !password || !email)
      return res.status(400).json({ success: false, message: 'Sab fields fill karo' });
    if (!/^\d{10}$/.test(phone))
      return res.status(400).json({ success: false, message: 'Phone number 10 digit ka hona chahiye' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ success: false, message: 'Valid email format daalo (e.g. name@gmail.com)' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password 6+ characters hona chahiye' });
    const existing = await Customer.findOne({ phone });
    const normalizedEmail = email.trim().toLowerCase();
    if (existing && (existing.isEmailVerified || existing.email !== normalizedEmail))
      return res.status(409).json({ success: false, message: 'Phone already registered' });
    const duplicate = await Customer.exists({ email: normalizedEmail, phone: { $ne: phone } });
    if (duplicate) return res.status(409).json({ success: false, message: 'Email already registered' });
    const otp = require('node:crypto').randomInt(100000, 1000000).toString();
    const customer = existing || new Customer({ phone, email: normalizedEmail });
    customer.name = name;
    customer.password = password;
    customer.regOtp = hashOtp(otp);
    customer.regOtpExpiry = new Date(Date.now() + 600000);
    await customer.save();
    await require('../utils/emailService').sendOtpEmail(normalizedEmail, otp, name);
    res.json({ success: true, message: `OTP bhej diya ${email} pe`, customerId: customer._id });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// STEP 2: Verify OTP → activate account
exports.verifyRegOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const customer = await Customer.findOne({ email: email.toLowerCase(), isEmailVerified: false });
    if (!customer) return res.status(404).json({ success: false, message: 'Account nahi mila ya pehle se verified hai' });
    if (!otpMatches(customer.regOtp, customer.regOtpExpiry, otp))
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    if (customer.regOtpExpiry < Date.now())
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya, dobara register karo' });

    customer.isEmailVerified = true;
    customer.regOtp = undefined;
    customer.regOtpExpiry = undefined;
    await customer.save();

    // Send welcome email
    const { sendWelcomeEmail } = require('../utils/emailService');
    sendWelcomeEmail(customer.email, customer.name);

    res.json({
      success: true,
      token: genToken(customer, 'customer'),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: 0 }
    });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { phone, email, password } = req.body;
    if ((!phone && !email) || !password)
      return res.status(400).json({ success: false, message: 'Enter your email or phone and password' });
    const matches = await Customer.find(phone ? { phone } : { email: email.trim().toLowerCase() }).limit(2);
    const customer = matches.length === 1 ? matches[0] : null;
    if (!customer || customer.isActive === false || !(await customer.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Email, phone or password is incorrect' });
    if (customer.isEmailVerified === false)
      return res.status(403).json({ success: false, message: 'Email verify nahi hui — pehle OTP verify karo', notVerified: true });
    if (customer.isBlocked)
      return res.status(403).json({ success: false, message: `Account block hai: ${customer.blockReason}` });
    customer.lastLogin = Date.now();
    await customer.save({ validateBeforeSave: false });
    res.json({
      success: true,
      token: genToken(customer, 'customer'),
      customer: { _id: customer._id, name: customer.name, phone: customer.phone, email: customer.email, role: 'customer', loyaltyPoints: customer.loyaltyPoints, totalOrders: customer.totalOrders }
    });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// GET ME
exports.getMe = async (req, res) => {
  const customer = await Customer.findById(req.customer._id).select('name phone email isEmailVerified avatar addresses wishlist penalties totalOrders totalSpent loyaltyPoints createdAt').populate('wishlist', 'name images price discountPrice stock');
  res.json({ success: true, customer });
};

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, currentPassword, emailOtp } = req.body;
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string')
      return res.status(400).json({ success: false, message: 'Invalid profile' });
    const normalized = email.trim().toLowerCase();
    const customer = await Customer.findById(req.customer._id).select('+pendingEmail +emailChangeDigest +emailChangeExpiry +googleSubject');
    if (normalized !== customer.email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || typeof currentPassword !== 'string' ||
          !(await customer.matchPassword(currentPassword)))
        return res.status(400).json({ success: false, message: 'Check email and current password' });
      if (await Customer.exists({ email: normalized, _id: { $ne: customer._id } }))
        return res.status(409).json({ success: false, message: 'Email unavailable' });
      const { consume } = require('../middleware/challengeLimits');
      if (!(await consume(emailOtp ? 'email-change-check' : 'email-change-send', customer.id, emailOtp ? 8 : 3)))
        return res.status(429).json({ success: false, message: 'Too many attempts. Try again later.' });
      if (!emailOtp) {
        const code = require('node:crypto').randomInt(100000, 1000000).toString();
        customer.pendingEmail = normalized;
        customer.emailChangeDigest = hashOtp(code);
        customer.emailChangeExpiry = new Date(Date.now() + 600000);
        await customer.save();
        await require('../utils/emailService').sendOtpEmail(normalized, code, customer.name);
        return res.status(202).json({ success: true, verificationRequired: true });
      }
      if (customer.pendingEmail !== normalized || !otpMatches(customer.emailChangeDigest, customer.emailChangeExpiry, emailOtp))
        return res.status(400).json({ success: false, message: 'Invalid or expired email code' });
      customer.email = normalized;
      customer.googleSubject = undefined;
      customer.isEmailVerified = true;
      customer.pendingEmail = customer.emailChangeDigest = customer.emailChangeExpiry = undefined;
      customer.resetOtp = customer.resetOtpExpiry = undefined;
    }
    customer.name = name.trim();
    await customer.save();
    res.json({ success: true, customer: { _id: customer.id, name: customer.name, email: customer.email } });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// CHANGE PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const customer = await Customer.findById(req.customer._id);
    if (!(await customer.matchPassword(currentPassword)))
      return res.status(400).json({ success: false, message: 'Current password galat hai' });
    customer.password = newPassword;
    customer.sessionVersion += 1;
    await customer.save();
    res.json({ success: true, message: 'Password change ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// ADD ADDRESS
exports.addAddress = async (req, res) => {
  try {
    const customer = await Customer.findById(req.customer._id);
    const { street, city, pincode, state = '', landmark = '', label = 'Home', isDefault = false } = req.body || {};
    if ([street, city, pincode, state, landmark, label].some(value => typeof value !== 'string' || value.length > 500) ||
        !street.trim() || !city.trim() || !/^\d{6}$/.test(pincode) || typeof isDefault !== 'boolean')
      return res.status(400).json({ success: false, message: 'Check your delivery address and six-digit pincode' });
    if (customer.addresses.length >= 20)
      return res.status(409).json({ success: false, message: 'Address book is full' });
    if (isDefault) customer.addresses.forEach(address => (address.isDefault = false));
    customer.addresses.push({ street, city, pincode, state, landmark, label, isDefault });
    await customer.save();
    res.json({ success: true, addresses: customer.addresses });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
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
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// FORGOT PASSWORD - Send OTP
exports.forgotPassword = async (req, res) => {
  try {
    const { phone } = req.body;
    const customer = await Customer.findOne({ phone });
    if (!customer) return res.status(404).json({ success: false, message: 'Is phone se koi account nahi hai' });
    if (!customer.email) return res.status(400).json({ success: false, message: 'Is account mein email nahi hai. Staff se contact karo.' });

    const otp = require('node:crypto').randomInt(100000, 1000000).toString();
    customer.resetOtp = hashOtp(otp);
    customer.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await customer.save();

    const { sendOtpEmail } = require('../utils/emailService');
    await sendOtpEmail(customer.email, otp, customer.name);

    // Mask email for display
    const masked = customer.email.replace(/(.{2})(.*)(@.*)/, '$1***$3');
    res.json({ success: true, message: `OTP bhej diya ${masked} pe` });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// VERIFY OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;
    const customer = await Customer.findOne({ phone });
    if (!customer) return res.status(404).json({ success: false, message: 'Account nahi mila' });
    if (!otpMatches(customer.resetOtp, customer.resetOtpExpiry, otp))
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    if (customer.resetOtpExpiry < Date.now())
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya, dobara try karo' });

    res.json({ success: true, message: 'OTP sahi hai!' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
  try {
    const { phone, otp, newPassword } = req.body;
    const customer = await Customer.findOne({ phone });
    if (!customer) return res.status(404).json({ success: false, message: 'Account nahi mila' });
    if (!otpMatches(customer.resetOtp, customer.resetOtpExpiry, otp))
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    if (customer.resetOtpExpiry < Date.now())
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya' });

    customer.password = newPassword;
    customer.sessionVersion += 1;
    customer.resetOtp = undefined;
    customer.resetOtpExpiry = undefined;
    await customer.save();

    res.json({ success: true, message: 'Password reset ho gaya! Ab login karo.' });
  } catch (err) { res.status(500).json({ success: false, message: 'Request could not be completed' }); }
};