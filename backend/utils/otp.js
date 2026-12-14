const { createHmac, randomInt, timingSafeEqual } = require('node:crypto');

const otpLifetime = 10 * 60 * 1000;

function digestOtp(account, purpose, otp) {
  return createHmac('sha256', process.env.JWT_SECRET)
    .update(JSON.stringify([String(account), purpose, otp]))
    .digest('hex');
}

function issueOtp(account, purpose) {
  const code = String(randomInt(100000, 1000000));
  return { code, hash: digestOtp(account, purpose, code), expiry: new Date(Date.now() + otpLifetime) };
}

function matchesOtp(account, purpose, code, hash, expiry) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code) ||
      typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash) || !(expiry > Date.now())) return false;
  return timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(digestOtp(account, purpose, code), 'hex'));
}

module.exports = { issueOtp, matchesOtp };
