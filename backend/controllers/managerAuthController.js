const { issueSession } = require('../utils/authSession');
const Manager = require('../models/Manager');
const Staff = require('../models/Staff');
const { sendOtpEmail } = require('../utils/emailService');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { createHash, timingSafeEqual } = require('node:crypto');
const { issueOtp, matchesOtp } = require('../utils/otp');

const normalizedEmail = email => typeof email === 'string' ? email.trim().toLowerCase() : '';
const validPassword = password => typeof password === 'string' && password.length >= 6 && Buffer.byteLength(password) <= 72;
const hash = value => createHash('sha256').update(value).digest();
const setupId = '000000000000000000000001';
const authError = (res, error) => {
  console.error('Staff or manager request failed:', error.name);
  return res.status(500).json({ success: false, message: 'Request complete nahi hui. Dobara try karo.' });
};

const genToken = (id, role, version = 0) =>
  jwt.sign({ id, role, version }, process.env.JWT_SECRET, { expiresIn: '1d' });

// SETUP FIRST MANAGER (one time)
exports.setupManager = async (req, res) => {
  const secret = process.env.MANAGER_SETUP_SECRET;
  const provided = req.get('X-Manager-Setup-Secret');
  if (!secret || secret.length < 32) return res.status(404).json({ success: false, message: 'Manager setup disabled' });
  if (!provided || !timingSafeEqual(hash(secret), hash(provided))) {
    return res.status(403).json({ success: false, message: 'Manager setup authorization required' });
  }
  try {
    const count = await Manager.countDocuments();
    if (count > 0)
      return res.status(400).json({ success: false, message: 'Manager already exists. Use /login' });
    const { name, email, password, phone } = req.body;
    if (typeof name !== 'string' || !name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail(email)) || !validPassword(password))
      return res.status(400).json({ success: false, message: 'Name, email, password zaruri hai' });
    const manager = await Manager.create({ _id: setupId, name, email: normalizedEmail(email), password, phone });
    res.status(201).json({ success: true, message: 'Manager account bana!', email: manager.email });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, message: 'Manager setup already completed' });
    return authError(res, err);
  }
};

// MANAGER LOGIN
exports.managerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!normalizedEmail(email) || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ success: false, message: 'Valid email aur password daalo' });
    }
    const manager = await Manager.findOne({ email: normalizedEmail(email), isActive: true });
    if (!manager || !(await manager.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Email ya password galat hai' });
    manager.lastLogin = Date.now();
    await manager.save({ validateBeforeSave: false });
    res.json({
      success: true,
      ...issueSession(res, 'manager', genToken(manager._id, 'manager')),
      manager: { _id: manager._id, name: manager.name, email: manager.email, role: 'manager' }
    });
  } catch (err) { return authError(res, err); }
};

// GET MANAGER PROFILE
exports.getManagerProfile = async (req, res) => {
  res.json({ success: true, manager: req.manager });
};

// ---- STAFF MANAGEMENT ----

// Add staff
exports.addStaff = async (req, res) => {
  try {
    const { name, email, password, phone, permissions } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email, password zaruri hai' });
    const exists = await Staff.findOne({ email });
    if (exists)
      return res.status(400).json({ success: false, message: 'Yeh email already registered hai' });
    const staff = await Staff.create({
      name, email, password, phone,
      createdBy: req.manager._id,
      permissions: permissions || {}
    });
    res.status(201).json({
      success: true,
      message: `${name} ka staff account bana!`,
      staff: { _id: staff._id, name: staff.name, email: staff.email, permissions: staff.permissions, isActive: staff.isActive }
    });
  } catch (err) { return authError(res, err); }
};

// Get all staff
exports.getAllStaff = async (req, res) => {
  try {
    const staffList = await Staff.find({ createdBy: req.manager._id }).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, staff: staffList });
  } catch (err) { return authError(res, err); }
};

// Update staff permissions / status
exports.updateStaff = async (req, res) => {
  try {
    const { permissions, isActive, name, phone } = req.body;
    const updateData = {};
    if (permissions) updateData.permissions = permissions;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    const staff = await Staff.findOneAndUpdate({ _id: req.params.staffId, createdBy: req.manager.id }, updateData, { returnDocument: 'after' }).select('-password');
    if (!staff) return res.status(404).json({ success: false, message: 'Staff nahi mila' });
    res.json({ success: true, staff });
  } catch (err) { return authError(res, err); }
};

// Delete staff
exports.deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findOneAndDelete({ _id: req.params.staffId, createdBy: req.manager.id });
    if (!staff) return res.status(404).json({ success: false, message: 'Staff nahi mila' });
    res.json({ success: true, message: 'Staff account delete ho gaya' });
  } catch (err) { return authError(res, err); }
};

// ---- STAFF LOGIN ----
exports.staffLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!normalizedEmail(email) || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ success: false, message: 'Valid email aur password daalo' });
    }
    const staff = await Staff.findOne({ email: normalizedEmail(email), isActive: true });
    if (!staff || !(await staff.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Email ya password galat hai' });
    staff.lastLogin = Date.now();
    await staff.save({ validateBeforeSave: false });
    res.json({
      success: true,
      ...issueSession(res, 'staff', genToken(staff._id, 'staff', staff.sessionVersion)),
      staff: { _id: staff._id, name: staff.name, email: staff.email, role: 'staff', permissions: staff.permissions }
    });
  } catch (err) { return authError(res, err); }
};

exports.getStaffProfile = async (req, res) => {
  res.json({ success: true, staff: req.staff });
};

exports.staffForgotPassword = async (req, res) => {
  try {
    const staff = await Staff.findOne({ email: normalizedEmail(req.body.email), isActive: true });
    if (staff) {
      const otp = issueOtp(staff.id, 'staff-reset');
      await Staff.updateOne({ _id: staff.id }, { $set: { resetOtp: otp.hash, resetOtpExpiry: otp.expiry } });
      await sendOtpEmail(staff.email, otp.code, staff.name).catch(() => console.error('Staff reset email delivery failed'));
    }
    return res.json({ success: true, message: 'Agar account eligible hai, OTP registered email par bheja gaya hai.' });
  } catch (error) { return authError(res, error); }
};

async function findResetStaff(email, otp) {
  const staff = await Staff.findOne({ email: normalizedEmail(email), isActive: true }).select('+resetOtp +resetOtpExpiry');
  return staff && matchesOtp(staff.id, 'staff-reset', otp, staff.resetOtp, staff.resetOtpExpiry) ? staff : null;
}

exports.staffVerifyOtp = async (req, res) => {
  try {
    const staff = await findResetStaff(req.body.email, req.body.otp);
    if (!staff) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    return res.json({ success: true, message: 'OTP sahi hai!' });
  } catch (error) { return authError(res, error); }
};

exports.staffResetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!validPassword(newPassword)) return res.status(400).json({ success: false, message: 'Valid new password daalo' });
    const staff = await findResetStaff(email, otp);
    if (!staff) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    const password = await bcrypt.hash(newPassword, 12);
    const result = await Staff.updateOne(
      { _id: staff.id, resetOtp: staff.resetOtp, resetOtpExpiry: { $gt: new Date() }, isActive: true },
      { $set: { password }, $unset: { resetOtp: 1, resetOtpExpiry: 1 }, $inc: { sessionVersion: 1 } }
    );
    if (!result.modifiedCount) return res.status(400).json({ success: false, message: 'OTP galat hai ya expire ho gaya' });
    return res.json({ success: true, message: 'Password reset ho gaya! Ab login karo.' });
  } catch (error) { return authError(res, error); }
};
