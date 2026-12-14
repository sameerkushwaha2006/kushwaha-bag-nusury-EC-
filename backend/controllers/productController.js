const Product = require('../models/Product');
const RestockAlert = require('../models/RestockAlert');
const { isEnabled: isPlantCareEnabled } = require('../utils/plantCareAI');
const { allocateBatches, quantityInBatches, inventoryRevision, batchQuantityChanges, preserveTrackedStock } = require('../utils/stockBatches');
const { checkStockAlerts } = require('../utils/stockChecker');

function sendCatalog(res, data) {
  res.set('Cache-Control', 'public, max-age=15, s-maxage=30');
  return res.json({ success: true, ...data });
}

const cardFields = 'name nameHindi category price discountPrice images stock stockThreshold ratings numReviews badge';

exports.getHomeCatalog = async (req, res, next) => {
  try {
    const query = { isActive: true };
    const cards = (filter, sort) => Product.find(filter).select(cardFields).slice('images', 1).sort(sort).limit(8).lean();
    const [featured, bestsellers, newest] = await Promise.all([
      cards({ ...query, isFeatured: true }, { createdAt: -1 }),
      cards(query, { sold: -1 }),
      cards(query, { createdAt: -1 })
    ]);
    return sendCatalog(res, { featured, bestsellers, newest });
  } catch (error) { next(error); }
};

// PUBLIC: Get all products with filters
exports.getProducts = async (req, res) => {
  try {
    const { category, search, sort, minPrice, maxPrice, page = 1, limit = 12, featured, badge } = req.query;
    const currentPage = Number(page);
    const pageSize = Number(limit);
    const skip = (currentPage - 1) * pageSize;
    const filters = [category, search, sort, minPrice, maxPrice, featured, badge];
    if (filters.some(value => value !== undefined && typeof value !== 'string') ||
        !Number.isSafeInteger(currentPage) || currentPage < 1 ||
        !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100 ||
        !Number.isSafeInteger(skip) || skip > 1000000 ||
        [minPrice, maxPrice].some(value => value && (!Number.isFinite(Number(value)) || Number(value) < 0))) {
      return res.status(400).json({ success: false, message: 'Invalid catalog filters' });
    }
    const query = { isActive: true };
    if (category) query.category = category;
    if (featured === 'true') query.isFeatured = true;
    if (badge) query.badge = badge;
    if (search?.trim()) query.$text = { $search: search.trim().slice(0, 200) };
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

    const [total, products] = await Promise.all([
      Product.countDocuments(query),
      Product.find(query).sort(sortObj).skip(skip).limit(pageSize)
    ]);
    return sendCatalog(res, { products, total, page: currentPage, pages: Math.ceil(total / pageSize) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PUBLIC: Single product
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true });
    if (!product) return res.status(404).json({ success: false, message: 'Poudha nahi mila' });
    res.json({ success: true, product, aiCareAvailable: isPlantCareEnabled(), restockAlertsAvailable: Boolean(process.env.BREVO_API_KEY) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PUBLIC: Recommend available plants with similar catalog attributes
exports.getRecommendations = async (req, res, next) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }
    const product = await Product.findOne({ _id: req.params.id, isActive: true })
      .select('category tags').lean();
    if (!product) {
      return res.status(404).json({ success: false, message: 'Poudha nahi mila' });
    }
    const tags = product.tags || [];
    const products = await Product.aggregate([
      { $match: {
        _id: { $ne: product._id },
        isActive: true,
        stock: { $gt: 0 },
        $or: [{ category: product.category }, { tags: { $in: tags } }]
      } },
      { $addFields: {
        relevance: { $add: [
          { $cond: [{ $eq: ['$category', product.category] }, 2, 0] },
          { $size: { $setIntersection: [{ $ifNull: ['$tags', []] }, { $literal: tags }] } }
        ] }
      } },
      { $sort: { relevance: -1, ratings: -1, _id: 1 } },
      { $limit: 4 },
      { $project: { name: 1, nameHindi: 1, images: 1, price: 1, discountPrice: 1,
        category: 1, ratings: 1, numReviews: 1, stock: 1, badge: 1 } }
    ]);
    res.json({ success: true, products });
  } catch (err) { next(err); }
};

// PUBLIC: Categories with count
exports.getCategories = async (req, res) => {
  try {
    const cats = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    return sendCatalog(res, { categories: cats });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Get all products (including inactive)
exports.staffGetProducts = async (req, res) => {
  try {
    const { search, category, stockAlert, page = 1, limit = 20 } = req.query;
    let query = {};
    if (category) query.category = category;
    if (search) query.$or = [{ name: new RegExp(search, 'i') }, { nameHindi: new RegExp(search, 'i') }];
    if (stockAlert === 'low') query.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$stockThreshold'] }] };
    if (stockAlert === 'out') query.stock = 0;

    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(Number(limit));

    res.json({ success: true, products, total, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Create product
exports.createProduct = async (req, res) => {
  try {
    // Handle uploaded images from multer
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(f => f.path);
    }
    const productData = { ...req.body, images };
    for (const key of Object.keys(productData)) {
      if (key.startsWith('$') || key.includes('.') || ['stockMovements', 'purchaseOrders', 'stockBatches', 'stockRevision'].includes(key)) {
        delete productData[key];
      }
    }
    if (typeof productData.tags === 'string') productData.tags = productData.tags.split(',').map(t => t.trim());
    if (productData.careTips && typeof productData.careTips === 'string') productData.careTips = JSON.parse(productData.careTips);
    if (productData.specifications && typeof productData.specifications === 'string') productData.specifications = JSON.parse(productData.specifications);

    const product = await Product.create(productData);
    res.status(201).json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Update product
exports.updateProduct = async (req, res) => {
  try {
    const updateData = { ...req.body };
    for (const key of Object.keys(updateData)) {
      if (key.startsWith('$') || key.includes('.') || ['stockMovements', 'purchaseOrders', 'stockBatches', 'stockRevision'].includes(key)) delete updateData[key];
    }
    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(f => f.path);
    }
    if (typeof updateData.tags === 'string') updateData.tags = updateData.tags.split(',').map(t => t.trim());
    if (updateData.careTips && typeof updateData.careTips === 'string') updateData.careTips = JSON.parse(updateData.careTips);
    if (updateData.specifications && typeof updateData.specifications === 'string') updateData.specifications = JSON.parse(updateData.specifications);

    const filter = { _id: req.params.id };
    const update = { $set: updateData };
    if (updateData.stock !== undefined) {
      const quantity = Number(updateData.stock);
      if (!Number.isSafeInteger(quantity) || quantity < 0) {
        return res.status(400).json({ success: false, message: 'Enter a valid stock quantity' });
      }
      filter.$expr = preserveTrackedStock(quantity);
      update.$inc = { stockRevision: 1 };
    }
    const product = await Product.findOneAndUpdate(filter, update, { returnDocument: 'after', runValidators: true });
    if (!product) {
      const exists = await Product.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        success: false, message: exists ? 'Use Stock history to reduce stock from a tracked batch' : 'Product nahi mila'
      });
    }
    checkStockAlerts();
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Delete product
exports.deleteProduct = async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Product delete ho gaya' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// STAFF: Update stock
exports.updateStock = async (req, res) => {
  try {
    const { stock, stockThreshold } = req.body;
    const update = {};
    if (stock !== undefined) { update.stock = Number(stock); update.outOfStockNotified = false; }
    if (stockThreshold !== undefined) update.stockThreshold = Number(stockThreshold);
    if (update.stock > 0) update.lowStockNotified = false;

    const filter = { _id: req.params.id };
    const change = { $set: update };
    if (stock !== undefined) {
      if (!Number.isSafeInteger(update.stock) || update.stock < 0) {
        return res.status(400).json({ success: false, message: 'Enter a valid stock quantity' });
      }
      filter.$expr = preserveTrackedStock(update.stock);
      change.$inc = { stockRevision: 1 };
    }
    const product = await Product.findOneAndUpdate(filter, change, { returnDocument: 'after', runValidators: true });
    if (!product) {
      const exists = await Product.exists({ _id: req.params.id });
      return res.status(exists ? 409 : 404).json({
        success: false, message: exists ? 'Use Stock history to reduce stock from a tracked batch' : 'Product nahi mila'
      });
    }
    checkStockAlerts();
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getStockMovements = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .select('name stock +stockMovements +stockBatches').slice('stockMovements', -100).lean();
    if (!product) return res.status(404).json({ message: 'Product nahi mila' });
    const batches = product.stockBatches || [];
    product.untrackedStock = Math.max(0, product.stock - quantityInBatches(batches));
    product.stockBatches = batches.filter(batch => batch.quantity > 0);
    res.json({ product });
  } catch (error) { next(error); }
};

exports.addStockMovement = async (req, res, next) => {
  const { delta, reason, batch, supplier = '' } = req.body;
  if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 100000 ||
      !['received', 'damaged', 'died', 'correction'].includes(reason) ||
      (reason === 'received' && delta < 0) ||
      (['damaged', 'died'].includes(reason) && delta > 0) ||
      typeof batch !== 'string' || !batch.trim() || batch.length > 80 ||
      typeof supplier !== 'string' || supplier.length > 120) {
    return res.status(400).json({ message: 'Valid batch, reason and stock change required' });
  }

  try {
    const label = batch.trim();
    const filter = { _id: req.params.id, stock: { $gte: Math.max(0, -delta) } };
    const update = {
      $inc: { stock: delta, stockRevision: 1 },
      $set: { lowStockNotified: false, outOfStockNotified: false },
      $push: { stockMovements: { delta, reason, batch: label, supplier: supplier.trim(), staff: req.staff.name } }
    };

    let arrayFilters;
    if (delta > 0) {
      update.$push.stockBatches = { batch: label, supplier: supplier.trim(), quantity: delta };
    } else {
      const current = await Product.findById(req.params.id).select('+stockBatches +stockRevision').lean();
      if (!current) return res.status(404).json({ message: 'Product nahi mila' });

      const batches = current.stockBatches || [];
      const matching = batches.filter(entry => entry.batch === label);
      if (matching.length) {
        const allocations = allocateBatches(matching, -delta);
        if (!allocations) return res.status(409).json({ message: 'Insufficient stock in this batch' });
        const changes = batchQuantityChanges(allocations, -1);
        Object.assign(update.$inc, changes.increments);
        arrayFilters = changes.arrayFilters;
      } else if (current.stock - quantityInBatches(batches) < -delta) {
        return res.status(409).json({ message: 'Insufficient untracked stock. Enter the actual batch reference.' });
      }
      filter.stockRevision = inventoryRevision(current);
    }

    const product = await Product.findOneAndUpdate(filter, update, {
      returnDocument: 'after', projection: { name: 1, stock: 1 }, ...(arrayFilters ? { arrayFilters } : {})
    });
    if (!product) return res.status(409).json({ message: 'Stock changed or is insufficient. Refresh and try again.' });
    checkStockAlerts();
    res.status(201).json({ product });
  } catch (error) { next(error); }
};

exports.addRestockAlert = async (req, res, next) => {
  if (!process.env.BREVO_API_KEY) return res.status(503).json({ message: 'Restock emails are unavailable' });
  if (!req.customer.isEmailVerified || !req.customer.email) {
    return res.status(400).json({ message: 'Verify your email first' });
  }
  try {
    const product = await Product.exists({ _id: req.params.id, isActive: true, stock: { $lte: 0 } });
    if (!product) return res.status(409).json({ message: 'This product is no longer sold out' });
    const key = { product: req.params.id, customer: req.customer._id };
    await RestockAlert.updateOne(key, { $setOnInsert: key }, { upsert: true });
    res.status(201).json({ success: true });
  } catch (error) {
    if (error.code === 11000) return res.json({ success: true });
    next(error);
  }
};
