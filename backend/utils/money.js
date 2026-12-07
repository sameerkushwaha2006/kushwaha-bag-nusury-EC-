function isRupeeAmount(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return false;
  const paise = Math.round(value * 100);
  return Number.isSafeInteger(paise) && paise / 100 === value;
}

module.exports = { isRupeeAmount };
