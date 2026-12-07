const { createHmac, timingSafeEqual } = require('node:crypto');

function hashOtp(code) {
  return createHmac('sha256', process.env.JWT_SECRET).update('otp:' + code).digest('hex');
}

function otpMatches(digest, expiry, code) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false;
  if (typeof digest !== 'string' || !/^[0-9a-f]{64}$/.test(digest)) return false;
  if (!(expiry instanceof Date) || !(expiry.getTime() > Date.now())) return false;
  return timingSafeEqual(Buffer.from(digest, 'hex'), Buffer.from(hashOtp(code), 'hex'));
}

module.exports = { hashOtp, otpMatches };
