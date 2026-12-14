const jwt = require('jsonwebtoken');
const { readSession, requireSessionHeader } = require('../utils/authSession');
const Customer = require('../models/Customer');
const Manager = require('../models/Manager');
const Staff = require('../models/Staff');

// ---- CUSTOMER ----
const customerProtect = async (req, res, next) => {
  const token = readSession(req, 'customer');
  if (!token) return res.status(401).json({ success: false, message: 'Login karo pehle' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'customer')
      return res.status(403).json({ success: false, message: 'Customer access only' });
    const customer = await Customer.findById(decoded.id).select('-password');
    if (!customer || customer.isActive === false || customer.isEmailVerified === false || (decoded.version ?? 0) !== customer.sessionVersion) return res.status(401).json({ success: false, message: 'Account nahi mila' });
    if (customer.isBlocked)
      return res.status(403).json({ success: false, message: `Account block hai: ${customer.blockReason}` });
    req.customer = customer;
    requireSessionHeader(req, res, next);
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid hai' });
  }
};

// ---- MANAGER ----
const managerProtect = async (req, res, next) => {
  const token = readSession(req, 'manager');
  if (!token) return res.status(401).json({ success: false, message: 'Manager login karo' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'manager')
      return res.status(403).json({ success: false, message: 'Manager access only' });
    const manager = await Manager.findById(decoded.id).select('-password');
    if (!manager || !manager.isActive)
      return res.status(401).json({ success: false, message: 'Manager account inactive' });
    req.manager = manager;
    requireSessionHeader(req, res, next);
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Manager token invalid' });
  }
};

// ---- STAFF ----
const staffProtect = async (req, res, next) => {
  const token = readSession(req, 'staff');
  if (!token) return res.status(401).json({ success: false, message: 'Staff login karo' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'staff')
      return res.status(403).json({ success: false, message: 'Staff access only' });
    const staff = await Staff.findById(decoded.id).select('-password');
    if (!staff || !staff.isActive || (decoded.version ?? 0) !== staff.sessionVersion)
      return res.status(401).json({ success: false, message: 'Staff account inactive' });
    req.staff = staff;
    requireSessionHeader(req, res, next);
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Staff token invalid' });
  }
};

// ---- PERMISSION CHECK ----
const checkPermission = (perm) => (req, res, next) => {
  if (req.staff?.permissions?.[perm] !== true)
    return res.status(403).json({ success: false, message: `Permission nahi hai: ${perm}` });
  next();
};

module.exports = { customerProtect, managerProtect, staffProtect, checkPermission };
