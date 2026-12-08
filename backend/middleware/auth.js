const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const Manager = require('../models/Manager');
const Staff = require('../models/Staff');

// ---- CUSTOMER ----
const customerProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer'))
    token = req.headers.authorization.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Login karo pehle' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'customer')
      return res.status(403).json({ success: false, message: 'Customer access only' });
    const customer = await Customer.findById(decoded.id).select('-password -resetOtp -resetOtpExpiry -regOtp -regOtpExpiry');
    if (!customer || customer.isActive === false) return res.status(401).json({ success: false, message: 'Account nahi mila' });
    if (customer.isBlocked)
      return res.status(403).json({ success: false, message: `Account block hai: ${customer.blockReason}` });
    if ((decoded.version ?? 0) !== customer.sessionVersion)
      return res.status(401).json({ success: false, message: 'Session expired' });
    req.customer = customer;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid hai' });
  }
};

// ---- MANAGER ----
const managerProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer'))
    token = req.headers.authorization.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Manager login karo' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'manager')
      return res.status(403).json({ success: false, message: 'Manager access only' });
    const manager = await Manager.findById(decoded.id).select('-password -resetOtp -resetOtpExpiry -regOtp -regOtpExpiry');
    if (!manager || !manager.isActive)
      return res.status(401).json({ success: false, message: 'Manager account inactive' });
    if ((decoded.version ?? 0) !== manager.sessionVersion)
      return res.status(401).json({ success: false, message: 'Session expired' });
    req.manager = manager;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Manager token invalid' });
  }
};

// ---- STAFF ----
const staffProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer'))
    token = req.headers.authorization.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Staff login karo' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'staff')
      return res.status(403).json({ success: false, message: 'Staff access only' });
    const staff = await Staff.findById(decoded.id).select('-password -resetOtp -resetOtpExpiry -regOtp -regOtpExpiry');
    if (!staff || !staff.isActive)
      return res.status(401).json({ success: false, message: 'Staff account inactive' });
    if ((decoded.version ?? 0) !== staff.sessionVersion)
      return res.status(401).json({ success: false, message: 'Session expired' });
    req.staff = staff;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Staff token invalid' });
  }
};

// ---- PERMISSION CHECK ----
const checkPermission = (perm) => (req, res, next) => {
  if (!req.staff.permissions[perm])
    return res.status(403).json({ success: false, message: `Permission nahi hai: ${perm}` });
  next();
};

function logout(role) {
  return async (req, res, next) => {
    try {
      const account = req[role];
      await account.constructor.updateOne({ _id: account._id }, { $inc: { sessionVersion: 1 } });
      res.json({ success: true });
    } catch (err) { next(err); }
  };
}

function managerPermission(permission) {
  return (req, res, next) => {
    if (req.manager.permissions && req.manager.permissions[permission] !== true)
      return res.status(403).json({ success: false, message: 'Manager permission required' });
    next();
  };
}

module.exports = { managerPermission, logout, customerProtect, managerProtect, staffProtect, checkPermission };
