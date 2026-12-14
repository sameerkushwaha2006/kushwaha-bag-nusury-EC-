const { createHash } = require('node:crypto');
const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 }
}, { versionKey: false });

const AuthAttempt = mongoose.model('AuthAttempt', schema);
const windowMs = 15 * 60 * 1000;

function authRateLimit(scope, accountField, maxAttempts) {
  return async (req, res, next) => {
    const account = req.body?.[accountField];
    if (accountField && (typeof account !== 'string' || !account.trim() || account.length > 254)) {
      return res.status(400).json({ success: false, message: 'Account identifier invalid hai' });
    }
    const bucket = Math.floor(Date.now() / windowMs);
    const expiresAt = new Date((bucket + 1) * windowMs);

    const increment = async (group, value) => {
      const key = createHash('sha256').update(JSON.stringify([scope, group, value, bucket])).digest('hex');
      const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } };
      try {
        return await AuthAttempt.findByIdAndUpdate(key, update, { upsert: true, returnDocument: 'after' }).lean();
      } catch (error) {
        if (error.code !== 11000) throw error;
        return AuthAttempt.findByIdAndUpdate(key, update, { returnDocument: 'after' }).lean();
      }
    };

    const block = () => {
      res.set('Retry-After', String(Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000))));
      return res.status(429).json({ success: false, message: 'Bahut zyada attempts. Thodi der baad try karo.' });
    };

    try {
      const network = await increment('network', req.ip);
      if (network.count > 100) return block();
      if (accountField) {
        const identity = await increment('account', account.trim().toLowerCase());
        if (identity.count > maxAttempts) return block();
      }
      next();
    } catch (error) { next(error); }
  };
}

module.exports = authRateLimit;
