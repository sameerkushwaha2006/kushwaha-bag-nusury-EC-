const express = require('express');
const jwt = require('jsonwebtoken');
const { randomBytes, createHash } = require('node:crypto');
const Owner = require('../models/Owner');
const Manager = require('../models/Manager');
const Staff = require('../models/Staff');
const { isRupeeAmount } = require('../utils/money');
const { ownerOtpStep } = require('../utils/ownerOtp');
const { consume } = require('../middleware/challengeLimits');
const { logout } = require('../middleware/auth');

const router = express.Router();
const activation = express.Router();
const models = new Map([['manager', Manager], ['staff', Staff]]);
const { staffPermissions, managerPermissions } = require('../utils/employeePermissions');
const projectEmployee = employee => ({
  _id: employee.id, name: employee.name, email: employee.email, isActive: employee.isActive,
  pending: Boolean(employee.activationExpiry), permissions: employee.permissions,
  ...(employee.couponLimits && { couponLimits: employee.couponLimits }),
});
const digest = token => createHash('sha256').update(token).digest('hex');
const bad = (res, status, message) => res.status(status).json({ success: false, message });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function protect(req, res, next) {
  const bearer = req.get('Authorization')?.match(/^Bearer (\S+)$/i);
  if (!bearer) return bad(res, 401, 'Owner sign-in required');
  let decoded;
  try { decoded = jwt.verify(bearer[1], process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { return bad(res, 401, 'Owner session expired'); }
  if (decoded.role !== 'owner') return bad(res, 403, 'Owner access only');
  const owner = await Owner.findById(decoded.id).select('name email +sessionVersion');
  if (!owner || decoded.version !== owner.sessionVersion) return bad(res, 401, 'Owner session expired');
  req.owner = owner;
  next();
}

router.post('/login', wrap(async (req, res) => {
  const { email, password, code } = req.body;
  if ([email, password, code].some(value => typeof value !== 'string') || email.length > 254 || Buffer.byteLength(password) > 72)
    return bad(res, 400, 'Invalid sign-in details');
  if (!(await consume('owner-login', 'owner', 10))) return bad(res, 429, 'Too many attempts. Try again later.');
  const owner = await Owner.findOne({ email: email.trim().toLowerCase() }).select('+password +sessionVersion');
  const step = ownerOtpStep(code);
  if (!owner || step === null || !(await owner.matchPassword(password))) return bad(res, 401, 'Invalid sign-in details');
  const consumed = await Owner.updateOne({ _id: owner.id, sessionVersion: owner.sessionVersion, lastOtpStep: { $lt: step } },
    { $set: { lastOtpStep: step } });
  if (!consumed.modifiedCount) return bad(res, 401, 'Use a fresh authenticator code');
  const token = jwt.sign({ id: owner.id, role: 'owner', version: owner.sessionVersion }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, owner: { name: owner.name, email: owner.email } });
}));

router.use(wrap(protect));
router.get('/me', (req, res) => res.json({ success: true, owner: { name: req.owner.name, email: req.owner.email } }));
router.post('/logout', logout('owner'));

router.get('/employees', wrap(async (_req, res) => {
  const records = await Promise.all([...models].map(async ([role, model]) => {
    const accounts = await model.find().select('name email isActive permissions couponLimits activationExpiry').sort({ name: 1 }).limit(200);
    return accounts.map(account => ({ ...projectEmployee(account), role }));
  }));
  res.json({ success: true, employees: records.flat() });
}));

router.post('/employees', wrap(async (req, res) => {
  const { role, email, name } = req.body;
  const Model = models.get(role);
  if (!Model || typeof name !== 'string' || !name.trim() || name.length > 100 || typeof email !== 'string' ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return bad(res, 400, 'Invalid employee details');
  const token = randomBytes(32).toString('hex');
  try {
    const employee = await Model.create({
      name: name.trim(), email: email.trim().toLowerCase(), isActive: false,
      password: randomBytes(32).toString('hex'), activationDigest: digest(token),
      activationExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
      permissions: Object.fromEntries((role === 'staff' ? staffPermissions : managerPermissions).map(key => [key, false])),
    });
    res.set('Cache-Control', 'no-store');
    res.status(201).json({ success: true, employee: { ...projectEmployee(employee), role }, token });
  } catch (err) {
    if (err.code !== 11000) throw err;
    return bad(res, 409, 'An employee already uses this email for this role');
  }
}));

router.patch('/employees/:role/:id', wrap(async (req, res) => {
  const Model = models.get(req.params.role);
  if (!Model) return bad(res, 404, 'Employee unavailable');
  const { isActive, permissions, couponLimits } = req.body;
  const changes = {};
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') return bad(res, 400, 'Invalid account status');
    changes.isActive = isActive;
  }
  if (permissions !== undefined) {
    const keys = Model === Staff ? staffPermissions : managerPermissions;
    if (!permissions || Array.isArray(permissions) || typeof permissions !== 'object' ||
        Object.entries(permissions).some(([key, value]) => !keys.includes(key) || typeof value !== 'boolean'))
      return bad(res, 400, 'Invalid employee permissions');
    if (Model === Manager) {
      if (keys.some(key => !Object.hasOwn(permissions, key))) return bad(res, 400, 'Supply all Manager permissions');
      changes.permissions = permissions;
    } else {
      for (const [key, value] of Object.entries(permissions)) changes['permissions.' + key] = value;
    }
  }
  if (couponLimits !== undefined) {
    if (Model !== Manager || !couponLimits || !isRupeeAmount(couponLimits.maxAmount) ||
        !isRupeeAmount(couponLimits.maxPercent) || couponLimits.maxPercent > 100)
      return bad(res, 400, 'Invalid Manager coupon limits');
    changes.couponLimits = { maxAmount: couponLimits.maxAmount, maxPercent: couponLimits.maxPercent };
  }
  if (!Object.keys(changes).length) return bad(res, 400, 'No employee changes supplied');
  const query = { _id: req.params.id };
  if (isActive === true) query.activationExpiry = null;
  const update = { $set: changes, $inc: { sessionVersion: 1, __v: 1 } };
  const employee = await Model.findOneAndUpdate(query, update, { returnDocument: 'after', runValidators: true })
    .select('name email isActive permissions couponLimits activationExpiry');
  if (!employee) return bad(res, 404, 'Employee unavailable or activation pending');
  res.json({ success: true, employee: { ...projectEmployee(employee), role: req.params.role } });
}));

router.post('/employees/:role/:id/invitation', wrap(async (req, res) => {
  const Model = models.get(req.params.role);
  if (!Model) return bad(res, 404, 'Employee unavailable');
  const token = randomBytes(32).toString('hex');
  const employee = await Model.findByIdAndUpdate(req.params.id, {
    $set: { isActive: false, activationDigest: digest(token), activationExpiry: new Date(Date.now() + 86400000) },
    $unset: { resetOtp: '', resetOtpExpiry: '' },
    $inc: { sessionVersion: 1, __v: 1 },
  }, { returnDocument: 'after' }).select('name email isActive permissions couponLimits activationExpiry');
  if (!employee) return bad(res, 404, 'Employee unavailable');
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, employee: { ...projectEmployee(employee), role: req.params.role }, token });
}));

activation.post('/activate', wrap(async (req, res) => {
  const { token, password } = req.body;
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token) ||
      typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password) > 72)
    return bad(res, 400, 'Invalid activation details');
  const selector = { activationDigest: digest(token), activationExpiry: { $gt: new Date() }, isActive: false };
  for (const Model of models.values()) {
    const employee = await Model.findOne(selector).select('_id');
    if (!employee) continue;
    const hash = await require('bcryptjs').hash(password, 12);
    const activated = await Model.updateOne({ ...selector, _id: employee.id }, {
      $set: { password: hash, isActive: true },
      $unset: { activationDigest: '', activationExpiry: '' },
      $inc: { sessionVersion: 1, __v: 1 },
    });
    if (activated.modifiedCount) return res.json({ success: true });
    break;
  }
  return bad(res, 400, 'Invitation is invalid or expired');
}));

module.exports = { ownerRoutes: router, activationRoutes: activation, ownerProtect: wrap(protect) };
