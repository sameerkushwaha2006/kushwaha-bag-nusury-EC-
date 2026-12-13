const Product = require('../models/Product');
const { isEnabled, generateCareGuide, identifyPlant } = require('../utils/plantCareAI');

const hourlyLimit = 20;
let windowStart = 0;
let attempts = 0;

function takeAiSlot(res) {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  if (now - windowStart >= hour) {
    windowStart = now;
    attempts = 0;
  }
  if (attempts >= hourlyLimit) {
    res.set('Retry-After', String(Math.ceil((windowStart + hour - now) / 1000)));
    res.status(429).json({ success: false, message: 'Plant AI limit reached. Please try again later.' });
    return false;
  }
  attempts += 1;

  return true;
}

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

  if (!takeAiSlot(res)) return;

  try {
    const guide = await generateCareGuide(product);
    return res.json({ success: true, guide });
  } catch {
    return res.status(502).json({ success: false, message: 'Care guide abhi available nahi hai. Baad mein try karo.' });
  }
};

exports.identifyPhoto = async (req, res) => {
  const photo = req.file?.buffer;
  const png = photo?.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const jpeg = photo?.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (!png && !jpeg) return res.status(400).json({ message: 'Choose a JPEG or PNG photo' });
  if (!takeAiSlot(res)) return;
  try {
    const identification = await identifyPlant(photo, png ? 'image/png' : 'image/jpeg');
    res.json({ identification });
  } catch {
    res.status(502).json({ message: 'Plant identification is temporarily unavailable' });
  }
};
