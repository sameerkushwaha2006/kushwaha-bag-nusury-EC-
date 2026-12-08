const { createHmac, timingSafeEqual } = require('node:crypto');

function ownerOtpStep(code, now = Date.now()) {
  const encoded = process.env.OWNER_TOTP_SECRET?.trim().toUpperCase();
  if (!encoded || !/^[A-Z2-7]{32,64}$/.test(encoded) || typeof code !== 'string' || !/^\d{6}$/.test(code)) return null;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...encoded].map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const secret = Buffer.from(bits.match(/.{8}/g).map(value => parseInt(value, 2)));
  const currentStep = Math.floor(now / 30000);
  for (const step of [currentStep, currentStep - 1, currentStep + 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const hash = createHmac('sha1', secret).update(counter).digest();
    const offset = hash.at(-1) & 15;
    const value = (hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
    if (timingSafeEqual(Buffer.from(String(value).padStart(6, '0')), Buffer.from(code))) return step;
  }
  return null;
}

module.exports = { ownerOtpStep };
