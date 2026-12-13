const Product = require('../models/Product');
const { isEnabled: isPlantCareEnabled } = require('../utils/plantCareAI');
const { checkStockAlerts } = require('../utils/stockChecker');
const { cloudinary } = require('../config/cloudinary');

// PUBLIC: Get all products with filters
exports.getProducts = async (req, res) => {
  try {
    const { category, search, sort, minPrice, maxPrice, page = 1, limit = 12, featured, badge } = req.query;
    let query = { isActive: true };
    if (category) query.category = category;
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
      .skip((page - 1) * limit).limit(Number(limit));

    res.json({ success: true, products, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PUBLIC: Single product
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true });
    if (!product) return res.status(404).json({ success: false, message: 'Poudha nahi mila' });
    res.json({ success: true, product, aiCareAvailable: isPlantCareEnabled() });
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
    res.json({ success: true, categories: cats });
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
    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(f => f.path);
    }
    if (typeof updateData.tags === 'string') updateData.tags = updateData.tags.split(',').map(t => t.trim());
    if (updateData.careTips && typeof updateData.careTips === 'string') updateData.careTips = JSON.parse(updateData.careTips);
    if (updateData.specifications && typeof updateData.specifications === 'string') updateData.specifications = JSON.parse(updateData.specifications);

    const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product nahi mila' });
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

    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product nahi mila' });
    checkStockAlerts();
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
