const Product = require('../models/Product');
const { withSaleableStock } = require('../services/stockBatches');
const { Notification } = require('../models/Others');

const checkStockAlerts = async () => {
  try {
    const products = await withSaleableStock(await Product.find({ isActive: true }));
    for (const p of products) {
      if (p.stock === 0 && !p.outOfStockNotified) {
        await Notification.create({
          type: 'out_of_stock',
          title: '❌ Out of Stock!',
          message: `"${p.name}" bilkul khatam ho gaya! Abhi restock karo.`,
          data: { productId: p._id, productName: p.name },
          priority: 'high'
        });
        await Product.findByIdAndUpdate(p._id, { outOfStockNotified: true, lowStockNotified: true });
      } else if (p.stock > 0 && p.stock <= p.stockThreshold && !p.lowStockNotified) {
        await Notification.create({
          type: 'low_stock',
          title: '⚠️ Low Stock Alert',
          message: `"${p.name}" ka sirf ${p.stock} bcha hai (limit: ${p.stockThreshold}). Restock karo!`,
          data: { productId: p._id, productName: p.name, stock: p.stock, threshold: p.stockThreshold },
          priority: 'high'
        });
        await Product.findByIdAndUpdate(p._id, { lowStockNotified: true });
      } else if (p.stock > p.stockThreshold && (p.lowStockNotified || p.outOfStockNotified)) {
        await Product.findByIdAndUpdate(p._id, { lowStockNotified: false, outOfStockNotified: false });
      }
    }
  } catch (err) {
    console.error('Stock check error:', err.message);
  }
};

module.exports = { checkStockAlerts };
