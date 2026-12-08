const { createHmac, timingSafeEqual } = require('node:crypto');

function config() {
  const { RAZORPAY_TEST_KEY_ID: key, RAZORPAY_TEST_KEY_SECRET: secret, RAZORPAY_WEBHOOK_SECRET: webhook } = process.env;
  if (process.env.RAZORPAY_SANDBOX_ENABLED !== 'true' || !/^rzp_test_[A-Za-z0-9]+$/.test(key || '') || !secret || !webhook)
    return null;
  return { key, secret, webhook };
}

function signed(data, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(data).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

async function request(path, options = {}) {
  const credentials = config();
  if (!credentials) throw Object.assign(new Error('Sandbox payments unavailable'), { status: 503 });
  const response = await fetch('https://api.razorpay.com/v1' + path, {
    ...options,
    signal: AbortSignal.timeout(10000),
    headers: {
      ...options.headers,
      Authorization: 'Basic ' + Buffer.from(credentials.key + ':' + credentials.secret).toString('base64'),
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) throw Object.assign(new Error('Sandbox provider did not accept the request'), { status: 502 });
  return response.json();
}

module.exports = { config, signed, request };
