const Product = require('../models/Product');
const { isEnabled, generateCareGuide } = require('../utils/plantCareAI');

const hourlyLimit = 20;
let windowStart = 0;
let attempts = 0;

exports.getCareGuide = async (req, res, next) => {
  if (!isEnabled()) {
    return res.status(503).json({ success: false, message: 'AI care guide is unavailable' });
  }
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid product ID' });
  }

  let product;
  try {
    product = await Product.findOne({ _id: req.params.id, isActive: true })
      .select('name nameHindi category careTips').lean();
  } catch (error) {
    return next(error);
  }
  if (!product) return res.status(404).json({ success: false, message: 'Poudha nahi mila' });

  const now = Date.now();
  const hour = 60 * 60 * 1000;
  if (now - windowStart >= hour) {
    windowStart = now;
    attempts = 0;
  }
  if (attempts >= hourlyLimit) {
    res.set('Retry-After', String(Math.ceil((windowStart + hour - now) / 1000)));
    return res.status(429).json({ success: false, message: 'Care guide limit reached. Please try again later.' });
  }
  attempts += 1;

  try {
    const guide = await generateCareGuide(product);
    return res.json({ success: true, guide });
  } catch {
    return res.status(502).json({ success: false, message: 'Care guide abhi available nahi hai. Baad mein try karo.' });
  }
};
