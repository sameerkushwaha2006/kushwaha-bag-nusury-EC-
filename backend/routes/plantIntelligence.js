const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const Product = require('../models/Product');
const Reference = require('../models/PlantReference');
const { publicCatalogueFilter } = require('../services/publicProducts');
const { describePhoto, matchPhoto } = require('../services/plantMatching');
const { preliminaryCare } = require('../utils/preliminaryPlantCare');

const customer = express.Router();
const owner = express.Router();
const photo = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 6, fieldSize: 512 },
}).single('photo');
const limit = rateLimit({
  windowMs: 60000, limit: 10, keyGenerator: req => String(req.customer._id), standardHeaders: 'draft-7', legacyHeaders: false,
});
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const lights = ['shade', 'indirect', 'direct'];
const spaces = ['small', 'balcony', 'garden'];
const efforts = ['low', 'regular'];
function validProfile({ light, space, effort }) {
  return lights.includes(light) && spaces.includes(space) && efforts.includes(effort);
}

function referenceView(record) {
  const { product, botanicalName, light, space, effort } = record;
  return { product, botanicalName, light, space, effort };
}
function publicProfiles(filter = {}, max = 200, descriptor = false) {
  const query = Reference.find({ ...filter, active: true }).sort({ updatedAt: -1 }).limit(max);
  if (descriptor) query.select('+descriptor');
  return query.populate({
    path: 'product', match: publicCatalogueFilter,
    select: 'name botanicalName price discountPrice careTips pickupOnly stock',
  }).lean();
}

customer.post('/identify', limit, photo, wrap(async (req, res) => {
  if (!req.file) return fail(res, 400, 'Choose a plant photo.');
  let descriptor;
  try { descriptor = await describePhoto(req.file.buffer); }
  catch { return fail(res, 400, 'Choose a valid JPG, PNG or WebP photo.'); }
  const referenceSet = descriptor ? (await publicProfiles({}, 200, true)).filter(record => record.product?.botanicalName === record.botanicalName) : [];
  const matches = descriptor ? matchPhoto(descriptor, referenceSet).map(referenceView) : [];
  res.json({
    matches,
    guidance: preliminaryCare(req.body.symptom),
    uncertainty: matches.length
      ? 'These are visually similar nursery references. A photo alone cannot confirm a species or disease.'
      : 'No reliable catalogue match was found. Try a sharp, well-lit close-up showing the leaves and stems, or contact Plant Doctor.',
  });
}));

customer.get('/recommendations', limit, wrap(async (req, res) => {
  if (!validProfile(req.query)) return fail(res, 400, 'Select your light, space and care preferences.');
  const { light, space, effort } = req.query;
  const profiles = (await publicProfiles({ light })).filter(record => record.product?.botanicalName === record.botanicalName && record.product.stock > 0 &&
    (space === record.space || (space !== 'small' && record.space === 'small')) &&
    (effort === 'regular' || record.effort === 'low'));
  const score = record => Number(record.space === space) * 2 + Number(record.effort === effort);
  res.json({ recommendations: profiles.sort((a, b) => score(b) - score(a)).slice(0, 8).map(referenceView) });
}));

owner.get('/', wrap(async (_req, res) => {
  const [references, products] = await Promise.all([
    Reference.find().select('product botanicalName light space effort active verifiedAt').sort({ updatedAt: -1 }).limit(200).populate('product', 'name').lean(),
    Product.find({ ...publicCatalogueFilter, botanicalName: { $type: 'string', $ne: '' } })
      .select('name botanicalName').sort({ name: 1 }).limit(200).lean(),
  ]);
  res.json({ references, products });
}));

owner.put('/:id', photo, wrap(async (req, res) => {
  if (!id(req.params.id)) return fail(res, 404, 'Product unavailable.');
  const product = await Product.findOne({ _id: req.params.id, ...publicCatalogueFilter }).select('botanicalName').lean();
  if (!product?.botanicalName) return fail(res, 409, 'A published plant with a verified botanical name is required.');
  if (!validProfile(req.body) || req.body.verified !== 'true' || !req.file)
    return fail(res, 400, 'Confirm the species, choose its growing conditions and provide a verified reference photo.');
  let descriptor;
  try { descriptor = await describePhoto(req.file.buffer); }
  catch { return fail(res, 400, 'Choose a valid reference photo.'); }
  if (!descriptor) return fail(res, 400, 'The reference photo needs visible leaf or stem details.');
  const { light, space, effort } = req.body;
  const existing = await Reference.exists({ product: product._id });
  if (!existing && await Reference.countDocuments({}) >= 200) return fail(res, 409, 'The reference library is full.');
  const reference = await Reference.findOneAndUpdate({ product: product._id }, {
    $set: { botanicalName: product.botanicalName, light, space, effort, descriptor, active: true, verifiedBy: req.owner._id, verifiedAt: new Date() },
  }, { upsert: true, returnDocument: 'after' }).select('product botanicalName light space effort active verifiedAt').lean();
  res.json({ reference });
}));

owner.patch('/:id/archive', wrap(async (req, res) => {
  if (!id(req.params.id)) return fail(res, 404, 'Reference unavailable.');
  const reference = await Reference.findOneAndUpdate({ product: req.params.id, active: true }, { $set: { active: false } });
  if (!reference) return fail(res, 404, 'Reference unavailable.');
  res.json({ success: true });
}));

module.exports = { plantCustomer: customer, plantOwner: owner };
