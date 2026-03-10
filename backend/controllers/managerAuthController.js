const Manager = require('../models/Manager');
const Staff = require('../models/Staff');
const { sendOtpEmail } = require('../utils/emailService');
const jwt = require('jsonwebtoken');

const genToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1d' });

// SETUP FIRST MANAGER (one time)
exports.setupManager = async (req, res) => {
  try {
    const count = await Manager.countDocuments();
    if (count > 0)
      return res.status(400).json({ success: false, message: 'Manager already exists. Use /login' });
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email, password zaruri hai' });
    const manager = await Manager.create({ name, email, password, phone });
    res.status(201).json({ success: true, message: 'Manager account bana!', email: manager.email });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// MANAGER LOGIN
exports.managerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const manager = await Manager.findOne({ email, isActive: true });
    if (!manager || !(await manager.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Email ya password galat hai' });
    manager.lastLogin = Date.now();
    await manager.save({ validateBeforeSave: false });
    res.json({
      success: true,
      token: genToken(manager._id, 'manager'),
      manager: { _id: manager._id, name: manager.name, email: manager.email, role: 'manager' }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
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
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// Get all staff
exports.getAllStaff = async (req, res) => {
  try {
    const staffList = await Staff.find({ createdBy: req.manager._id }).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, staff: staffList });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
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
    const staff = await Staff.findByIdAndUpdate(req.params.staffId, updateData, { new: true }).select('-password');
    if (!staff) return res.status(404).json({ success: false, message: 'Staff nahi mila' });
    res.json({ success: true, staff });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// Delete staff
exports.deleteStaff = async (req, res) => {
  try {
    await Staff.findByIdAndDelete(req.params.staffId);
    res.json({ success: true, message: 'Staff account delete ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ---- STAFF LOGIN ----
exports.staffLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const staff = await Staff.findOne({ email, isActive: true });
    if (!staff || !(await staff.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Email ya password galat hai' });
    staff.lastLogin = Date.now();
    await staff.save({ validateBeforeSave: false });
    res.json({
      success: true,
      token: genToken(staff._id, 'staff'),
      staff: { _id: staff._id, name: staff.name, email: staff.email, role: 'staff', permissions: staff.permissions }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getStaffProfile = async (req, res) => {
  res.json({ success: true, staff: req.staff });
};

// ── STAFF FORGOT PASSWORD ──

exports.staffForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const staff = await Staff.findOne({ email: email.toLowerCase() });
    if (!staff) return res.status(404).json({ success: false, message: 'Is email se koi staff account nahi hai' });
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    staff.resetOtp = otp;
    staff.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await staff.save();
    await sendOtpEmail(staff.email, otp, staff.name);
    res.json({ success: true, message: `OTP bhej diya ${email} pe` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.staffVerifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const staff = await Staff.findOne({ email: email.toLowerCase() });
    if (!staff || staff.resetOtp !== otp)
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    if (staff.resetOtpExpiry < Date.now())
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya' });
    res.json({ success: true, message: 'OTP sahi hai!' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.staffResetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const staff = await Staff.findOne({ email: email.toLowerCase() });
    if (!staff || staff.resetOtp !== otp)
      return res.status(400).json({ success: false, message: 'OTP galat hai' });
    if (staff.resetOtpExpiry < Date.now())
      return res.status(400).json({ success: false, message: 'OTP expire ho gaya' });
    staff.password = newPassword;
    staff.resetOtp = undefined;
    staff.resetOtpExpiry = undefined;
    await staff.save();
    res.json({ success: true, message: 'Password reset ho gaya! Ab login karo.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};