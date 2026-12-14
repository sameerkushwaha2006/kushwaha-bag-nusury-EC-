const mongoose = require('mongoose');
const { createHmac } = require('node:crypto');

const attempts = new mongoose.Schema({
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false });
const ChallengeWindow = mongoose.model('ChallengeWindow', attempts);
const windowMs = 10 * 60 * 1000;

// Verification and final reset share a budget. Resending never clears it.
const policies = new Map([
  ['/api/customer/auth/register', ['customer-registration-send', 'email', 3]],
  ['/api/customer/auth/verify-reg-otp', ['customer-registration-check', 'email', 8]],
  ['/api/customer/auth/forgot-password', ['customer-reset-send', 'phone', 3]],
  ['/api/customer/auth/verify-otp', ['customer-reset-check', 'phone', 8]],
  ['/api/customer/auth/reset-password', ['customer-reset-check', 'phone', 8]],
  ['/api/staff/auth/forgot-password', ['staff-reset-send', 'email', 3]],
  ['/api/staff/auth/verify-otp', ['staff-reset-check', 'email', 8]],
  ['/api/staff/auth/reset-password', ['staff-reset-check', 'email', 8]],
]);

async function consume(scope, identifier, max) {
  const key = createHmac('sha256', process.env.JWT_SECRET).update(scope + ':' + identifier).digest('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);
  // Concurrent first requests may race on upsert. The losing request
  // increments the winning document, preserving the same budget.
  const expired = { $lte: [{ $ifNull: ['$expiresAt', new Date(0)] }, now] };
  const update = [{ $set: {
    count: { $cond: [expired, 1, { $add: ['$count', 1] }] },
    expiresAt: { $cond: [expired, expiresAt, '$expiresAt'] },
  } }];
  let record;
  try {
    record = await ChallengeWindow.findOneAndUpdate({ _id: key }, update, { upsert: true, returnDocument: 'after', updatePipeline: true });
  } catch (err) {
    if (err.code !== 11000) throw err;
    record = await ChallengeWindow.findByIdAndUpdate(key, update, { returnDocument: 'after', updatePipeline: true });
  }
  return record.count <= max;
}

async function challengeLimits(req, res, next) {
  const policy = policies.get(req.path.toLowerCase().replace(/\/$/, ''));
  if (!policy) return next();
  const [scope, field, limit] = policy;
  const raw = req.body[field];
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 254)
    return res.status(400).json({ success: false, message: 'Invalid account identifier' });
  try {
    if (await consume(scope, raw.trim().toLowerCase(), limit)) return next();
    res.set('Retry-After', String(windowMs / 1000));
    return res.status(429).json({ success: false, message: 'Too many attempts. Try again later.' });
  } catch {
    return res.status(503).json({ success: false, message: 'Verification temporarily unavailable' });
  }
}

module.exports = { challengeLimits, consume };
