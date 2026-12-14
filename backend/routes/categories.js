const express = require('express');
const Category = require('../models/Category');
const { categories, legacy, validSlug } = require('../services/categories');
const { ownerProtect } = require('./owner');
const router = express.Router();
const management = express.Router();
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const reject = (res, status, message) => res.status(status).json({ success: false, message });

router.get('/', wrap(async (_req, res) => res.json({ success: true, categories: await categories() })));
management.get('/manage', wrap(async (_req, res) => res.json({ success: true, categories: await categories(true) })));

management.post('/', wrap(async (req, res) => {
  const { slug, name, parent = null, position = 0 } = req.body;
  if (!validSlug(slug) || legacy.has(slug) || typeof name !== 'string' || !name.trim() || name.length > 80 ||
      !Number.isInteger(position) || position < 0 || position > 9999)
    return reject(res, 400, 'Invalid category details');
  if (parent !== null) {
    const all = await categories(true);
    if (!all.some(category => category.slug === parent && category.parent === null))
      return reject(res, 400, 'Select an existing top-level category');
  }
  try {
    const saved = await Category.create({ slug, name, parent, position });
    res.status(201).json({ success: true, category: saved });
  } catch (err) {
    if (err.code === 11000) return reject(res, 409, 'Category slug is already in use');
    throw err;
  }
}));

management.patch('/:slug', wrap(async (req, res) => {
  const { slug } = req.params;
  const { name, active, position } = req.body;
  if (!validSlug(slug) || (name !== undefined && (typeof name !== 'string' || !name.trim() || name.length > 80)) ||
      (active !== undefined && typeof active !== 'boolean') ||
      (position !== undefined && (!Number.isInteger(position) || position < 0 || position > 9999)))
    return reject(res, 400, 'Invalid category details');
  const changes = {};
  if (name !== undefined) changes.name = name;
  if (active !== undefined) changes.active = active;
  if (position !== undefined) changes.position = position;
  if (!Object.keys(changes).length) return reject(res, 400, 'No category changes supplied');

  // Upsert an override only for known historical slugs.
  const original = legacy.get(slug);
  const insert = original ? {
    slug, parent: null, ...(name === undefined && { name: original }),
    ...(position === undefined && { position: [...legacy.keys()].indexOf(slug) }),
  } : {};
  const update = { $set: changes, ...(original && { $setOnInsert: insert }) };
  const category = await Category.findOneAndUpdate({ slug }, update, { upsert: Boolean(original), returnDocument: 'after', runValidators: true });
  if (!category) return reject(res, 404, 'Category unavailable');
  res.json({ success: true, category });
}));

router.use(ownerProtect, management);
module.exports = { categoryRoutes: router, categoryManagement: management };
