const { readPagination } = require('../utils/pagination');
const { publicCatalogueFilter } = require('../services/publicProducts');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { withSaleableStock } = require('../services/stockBatches');
const { recordStock } = require('../services/stockLedger');
const stockActor = req => (req.owner || req.manager || req.staff)._id;
const { categories } = require('../services/categories');
const { checkStockAlerts } = require('../utils/stockChecker');

// PUBLIC: Get all products with filters
exports.getProducts = async (req, res) => {
  try {
    const { category, search, sort, minPrice, maxPrice, featured, badge } = req.query;
    const { offset, page, limit } = readPagination(req.query, 12, 100);
    if (search !== undefined && (typeof search !== 'string' || search.length > 120))
      return res.status(400).json({ success: false, message: 'Enter search text up to 120 characters' });
    const priceInputs = [minPrice, maxPrice].filter(value => value !== undefined && value !== '');
    if (priceInputs.some(value => typeof value !== 'string' || !/^\d+(\.\d{1,2})?$/.test(value) || !Number.isFinite(Number(value))) ||
        (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)))
      return res.status(400).json({ success: false, message: 'Invalid price filter' });
    let query = { ...publicCatalogueFilter };
    if (category) {
      const available = await categories();
      const matches = available.filter(item => item.slug === category || item.parent === category).map(item => item.slug);
      query.category = { $in: matches };
    }
    if (featured === 'true') query.isFeatured = true;
    if (badge) query.badge = badge;
    if (search) query.$text = { $search: search };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { ratings: -1 };
    else if (sort === 'popular') sortObj = { sold: -1 };

    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort(sortObj)
      .skip(offset).limit(limit);

    res.json({ success: true, products: await withSaleableStock(products), total, page, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};

// PUBLIC: Single product
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, ...publicCatalogueFilter });
    if (!product) return res.status(404).json({ success: false, message: 'Poudha nahi mila' });
    const root = product.variantOf || product.id;
    const variants = await Product.find({ ...publicCatalogueFilter, $or: [{ _id: root }, { variantOf: root }] })
      .select('name variantLabel stockUnit price discountPrice stock batchTracked').sort({ createdAt: 1 }).limit(100);
    const [[available], availableVariants] = await Promise.all([withSaleableStock([product]), withSaleableStock(variants)]);
    res.json({ success: true, product: available, variants: availableVariants });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};

// PUBLIC: Categories with count
exports.getCategories = async (req, res) => {
  try {
    const cats = await Product.aggregate([
      { $match: publicCatalogueFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const available = await categories();
    const metadata = new Map(available.map(item => [item.slug, item]));
    res.json({ success: true, categories: cats.filter(item => metadata.has(item._id)).map(item => ({
      ...item, name: metadata.get(item._id).name, parent: metadata.get(item._id).parent,
    })) });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};

function canReadCost(req) {
  return Boolean(req.owner || (req.manager && (!req.manager.permissions || req.manager.permissions.pricing === true)));
}

// STAFF: Get all products (including inactive)
exports.staffGetProducts = async (req, res) => {
  try {
    const { search, category, stockAlert } = req.query;
    const { offset, limit } = readPagination(req.query, 20, 200);
    let query = { archivedAt: null };
    if (category) query.category = category;
    if (typeof search === 'string' && search.trim()) {
      const term = search.trim().slice(0, 120);
      const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: pattern }, { nameHindi: pattern }, { botanicalName: pattern }, { sku: term.toUpperCase() }];
    }
    if (stockAlert === 'low') query.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$stockThreshold'] }] };
    if (stockAlert === 'out') query.stock = 0;

    const total = await Product.countDocuments(query);
    const listing = Product.find(query).sort({ createdAt: -1 }).skip(offset).limit(limit);
    if (canReadCost(req)) listing.select('+purchaseCost');
    const products = await listing;

    res.json({ success: true, products, total, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};

exports.staffGetProduct = async (req, res, next) => {
  try {
    const query = Product.findOne({ _id: req.params.id, archivedAt: null });
    if (canReadCost(req)) query.select('+purchaseCost');
    const product = await query;
    if (!product) return res.status(404).json({ success: false, message: 'Product unavailable' });
    res.json({ success: true, product });
  } catch (err) { next(err); }
};

const { isRupeeAmount } = require('../utils/money');

const editableFields = new Set(['name', 'nameHindi', 'botanicalName', 'sku', 'variantOf', 'variantLabel', 'stockUnit', 'purchaseCost', 'category', 'description', 'price', 'discountPrice',
  'stock', 'stockThreshold', 'expectedStock', 'batchTracked', 'tags', 'badge', 'isFeatured', 'isActive', 'pickupOnly', 'careTips', 'specifications']);

function productFields(req) {
  for (const key of Object.keys(req.body)) {
    if (!editableFields.has(key)) throw Object.assign(new Error('Unknown product field'), { status: 400 });
    if (key === 'purchaseCost' && !canReadCost(req))
      throw Object.assign(new Error('Cost access requires pricing permission'), { status: 403 });
    if (req.manager?.permissions && ['price', 'discountPrice'].includes(key) && !req.manager.permissions.pricing)
      throw Object.assign(new Error('Pricing permission required'), { status: 403 });
    if (['stock', 'stockThreshold', 'expectedStock'].includes(key) && (req.staff ? !req.staff.permissions.manageStock
      : req.manager?.permissions && !req.manager.permissions.inventory))
      throw Object.assign(new Error('Stock permission required'), { status: 403 });
  }
  const result = { ...req.body };
  for (const field of ['stock', 'stockThreshold', 'expectedStock']) {
    const raw = result[field];
    if (raw === undefined) continue;
    const value = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw;
    if (!Number.isSafeInteger(value) || value < 0)
      throw Object.assign(new Error('Invalid stock count'), { status: 400 });
    result[field] = value;
  }
  if (result.batchTracked !== undefined) {
    if (req.params.id || ![true, false, 'true', 'false'].includes(result.batchTracked))
      throw Object.assign(new Error('Batch tracking is chosen at SKU creation'), { status: 400 });
    result.batchTracked = result.batchTracked === true || result.batchTracked === 'true';
    if (result.batchTracked && ((!req.owner && !req.manager) || result.stock > 0))
      throw Object.assign(new Error('Start batch-tracked products at zero stock and receive each lot separately'), { status: 400 });
  }
  if (result.variantOf !== undefined && (req.params.id || !mongoose.isObjectIdOrHexString(result.variantOf)))
    throw Object.assign(new Error('Variant parent must be selected when creating the product'), { status: 400 });
  if (result.variantLabel !== undefined && (typeof result.variantLabel !== 'string' || result.variantLabel.length > 80))
    throw Object.assign(new Error('Invalid variant label'), { status: 400 });
  if (result.sku !== undefined) {
    if (typeof result.sku !== 'string' || (result.sku.trim() && !/^[A-Z0-9][A-Z0-9_.-]{0,63}$/i.test(result.sku.trim())))
      throw Object.assign(new Error('Invalid SKU'), { status: 400 });
    result.sku = result.sku.trim().toUpperCase() || null;
  }
  for (const field of ['price', 'discountPrice', 'purchaseCost']) {
    if (result[field] === undefined) continue;
    const raw = result[field];
    if (field === 'purchaseCost' && (raw === '' || raw === null)) { result[field] = null; continue; }
    const value = field === 'discountPrice' && raw === '' ? 0
      : typeof raw === 'string' && /^\d+(\.\d{1,2})?$/.test(raw) ? Number(raw) : raw;
    if (!isRupeeAmount(value)) throw Object.assign(new Error('Invalid product price'), { status: 400 });
    result[field] = value;
  }
  return result;
}

// STAFF: Create product
exports.createProduct = async (req, res) => {
  try {
    // Handle uploaded images from multer
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(f => f.path);
    }
    const productData = { ...productFields(req), images };
    if (!(await categories()).some(item => item.slug === productData.category))
      return res.status(400).json({ success: false, message: 'Select an active category' });
    if (productData.variantOf) {
      if (!req.owner && !req.manager) return res.status(403).json({ success: false, message: 'Catalogue role required' });
      if (!productData.variantLabel?.trim() || !productData.sku)
        return res.status(400).json({ success: false, message: 'Variants need a label and unique SKU' });
      const base = await Product.findOne({ _id: productData.variantOf, variantOf: null, archivedAt: null }).select('_id');
      if (!base) return res.status(400).json({ success: false, message: 'Select a base product' });
    }
    if (typeof productData.tags === 'string') productData.tags = productData.tags.split(',').map(t => t.trim());
    if (productData.careTips && typeof productData.careTips === 'string') productData.careTips = JSON.parse(productData.careTips);
    if (productData.specifications && typeof productData.specifications === 'string') productData.specifications = JSON.parse(productData.specifications);

    if (productData.discountPrice > productData.price)
      return res.status(400).json({ success: false, message: 'Discount price exceeds regular price' });
    const product = await mongoose.connection.transaction(async session => {
      const record = new Product(productData);
      await record.save({ session });
      await recordStock(session, record._id, 0, record.stock, { kind: 'opening', actor: stockActor(req) });
      return record;
    });
    res.status(201).json({ success: true, product });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, message: 'SKU already in use' });
    res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' });
  }
};

// STAFF: Update product
exports.updateProduct = async (req, res) => {
  try {
    const updateData = productFields(req);
    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(f => f.path);
    }
    if (typeof updateData.tags === 'string') updateData.tags = updateData.tags.split(',').map(t => t.trim());
    if (updateData.careTips && typeof updateData.careTips === 'string') updateData.careTips = JSON.parse(updateData.careTips);
    if (updateData.specifications && typeof updateData.specifications === 'string') updateData.specifications = JSON.parse(updateData.specifications);

    const query = { _id: req.params.id, archivedAt: null };
    const current = await Product.findOne(query).select('price discountPrice category sku variantOf variantLabel stockUnit batchTracked');
    if (!current) return res.status(404).json({ success: false, message: 'Product unavailable' });
    if (current.batchTracked && updateData.stock !== undefined)
      return res.status(400).json({ success: false, message: 'Adjust batch stock in the inventory ledger' });
    if (updateData.stockUnit !== undefined && (updateData.stockUnit === 'g') !== (current.stockUnit === 'g'))
      return res.status(400).json({ success: false, message: 'Create a separate SKU to change between count and weight stock' });
    if (current.variantOf && (!(updateData.variantLabel ?? current.variantLabel)?.trim() ||
        !(updateData.sku === undefined ? current.sku : updateData.sku)))
      return res.status(400).json({ success: false, message: 'Variants need a label and unique SKU' });
    if (updateData.category !== undefined && updateData.category !== current.category &&
        !(await categories()).some(item => item.slug === updateData.category))
      return res.status(400).json({ success: false, message: 'Select an active category' });
    if (updateData.price !== undefined || updateData.discountPrice !== undefined) {
      if ((updateData.discountPrice ?? current.discountPrice) > (updateData.price ?? current.price))
        return res.status(400).json({ success: false, message: 'Discount price exceeds regular price' });
      if (updateData.price === undefined) query.price = current.price;
      if (updateData.discountPrice === undefined)
        query.discountPrice = current.discountPrice === 0 ? { $in: [0, null] } : current.discountPrice;
    }
    const expected = updateData.expectedStock;
    delete updateData.expectedStock;
    const product = await mongoose.connection.transaction(async session => {
      if (expected !== undefined && updateData.stock !== undefined) query.stock = expected;
      const previous = await Product.findOneAndUpdate(query, { $set: updateData }, { session, runValidators: true });
      if (!previous) return null;
      if (updateData.stock !== undefined)
        await recordStock(session, previous._id, previous.stock, updateData.stock, { kind: 'count_adjustment', actor: stockActor(req) });
      return Product.findById(previous._id).session(session);
    });
    if (!product) return res.status(409).json({ success: false, message: 'Product changed. Reload and try again.' });
    checkStockAlerts();
    res.json({ success: true, product });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, message: 'SKU already in use' });
    res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' });
  }
};

// STAFF: Delete product
exports.deleteProduct = async (req, res) => {
  if (req.manager?.permissions && !req.manager.permissions.archiveProducts)
    return res.status(403).json({ success: false, message: 'Product archive permission required' });
  try {
    const product = await Product.findOneAndUpdate({ _id: req.params.id, archivedAt: null }, { isActive: false, archivedAt: new Date() });
    if (!product) return res.status(404).json({ success: false, message: "Product unavailable" });
    res.json({ success: true, message: 'Product delete ho gaya' });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};

// STAFF: Update stock
exports.updateStock = async (req, res) => {
  try {
    const { stock, stockThreshold, expectedStock } = req.body;
    if ([stock, stockThreshold, expectedStock].some(value => value !== undefined && (!Number.isSafeInteger(value) || value < 0)))
      return res.status(400).json({ success: false, message: 'Invalid stock count' });
    const update = {};
    if (stock !== undefined) { update.stock = stock; update.outOfStockNotified = false; }
    if (stockThreshold !== undefined) update.stockThreshold = stockThreshold;
    if (update.stock > 0) update.lowStockNotified = false;
    if (!Object.keys(update).length) return res.status(400).json({ success: false, message: 'Enter a stock change' });
    const query = { _id: req.params.id, archivedAt: null };
    if (stock !== undefined) query.batchTracked = { $ne: true };
    if (expectedStock !== undefined && stock !== undefined) query.stock = expectedStock;

    const product = await mongoose.connection.transaction(async session => {
      const previous = await Product.findOneAndUpdate(query, { $set: update }, { session, runValidators: true });
      if (!previous) return null;
      if (stock !== undefined)
        await recordStock(session, previous._id, previous.stock, stock, { kind: 'count_adjustment', actor: stockActor(req) });
      return Product.findById(previous._id).session(session);
    });
    if (!product) return res.status(expectedStock === undefined ? 404 : 409).json({ success: false, message: 'Stock changed or product unavailable' });
    checkStockAlerts();
    res.json({ success: true, product });
  } catch (err) { res.status(err.status || 400).json({ success: false, message: err.status ? err.message : 'Product request failed' }); }
};


exports.duplicateProduct = async (req, res, next) => {
  if (!canReadCost(req)) return res.status(403).json({ success: false, message: 'Pricing permission required to duplicate products' });
  try {
    const original = await Product.findOne({ _id: req.params.id, archivedAt: null }).select('+purchaseCost');
    if (!original) return res.status(404).json({ success: false, message: 'Product unavailable' });
    const fields = ['nameHindi', 'botanicalName', 'category', 'description', 'price', 'purchaseCost', 'discountPrice',
      'stockUnit', 'stockThreshold', 'pickupOnly', 'careTips', 'specifications', 'tags', 'images'];
    const copy = Object.fromEntries(fields.map(field => [field, original[field]]));
    const product = await Product.create({ ...copy, name: original.name + ' (copy)', isActive: false });
    res.status(201).json({ success: true, product });
  } catch (error) { next(error); }
};
