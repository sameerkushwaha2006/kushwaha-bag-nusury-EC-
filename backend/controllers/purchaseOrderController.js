const { Types } = require('mongoose');
const Product = require('../models/Product');
const { checkStockAlerts } = require('../utils/stockChecker');

const objectIdPattern = /^[a-f0-9]{24}$/i;
const orderIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const maxOpenOrders = 50;

exports.list = async (req, res, next) => {
  if (!objectIdPattern.test(req.params.id)) return res.status(400).json({ message: 'Invalid product ID' });

  try {
    const [product] = await Product.aggregate([
      { $match: { _id: new Types.ObjectId(req.params.id) } },
      { $project: {
        name: 1,
        stock: 1,
        openOrders: { $filter: { input: { $ifNull: ['$purchaseOrders', []] }, cond: { $eq: ['$$this.status', 'open'] } } },
        recentOrders: { $slice: [{ $filter: {
          input: { $ifNull: ['$purchaseOrders', []] }, cond: { $ne: ['$$this.status', 'open'] }
        } }, -25] }
      } }
    ]);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ product });
  } catch (error) { next(error); }
};

exports.create = async (req, res, next) => {
  const { requestId, supplier, quantity, unitCostPaise } = req.body;
  if (!objectIdPattern.test(req.params.id) || typeof requestId !== 'string' || !orderIdPattern.test(requestId) ||
      typeof supplier !== 'string' || !supplier.trim() || supplier.length > 120 ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 100000 ||
      !Number.isInteger(unitCostPaise) || unitCostPaise < 0 || unitCostPaise > 100000000) {
    return res.status(400).json({ message: 'Enter a valid supplier, quantity and unit cost' });
  }

  const order = {
    _id: requestId, supplier: supplier.trim(), quantity, unitCostPaise,
    status: 'open', createdAt: new Date(), createdBy: req.staff.name
  };

  try {
    const result = await Product.updateOne(
      {
        _id: req.params.id, 'purchaseOrders._id': { $ne: requestId },
        $expr: { $lt: [{ $size: { $filter: {
          input: { $ifNull: ['$purchaseOrders', []] }, cond: { $eq: ['$$this.status', 'open'] }
        } } }, maxOpenOrders] }
      },
      { $push: { purchaseOrders: order } }
    );
    if (result.modifiedCount) return res.status(201).json({ order });

    const product = await Product.findById(req.params.id)
      .select({ purchaseOrders: { $elemMatch: { _id: requestId } } }).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const existing = product.purchaseOrders?.[0];
    if (existing?.supplier === order.supplier && existing.quantity === quantity && existing.unitCostPaise === unitCostPaise) {
      return res.json({ order: existing });
    }
    return res.status(409).json({ message: existing ? 'Order request already used' : 'Too many open purchase orders for this product' });
  } catch (error) { next(error); }
};

exports.close = async (req, res, next) => {
  const { id, orderId } = req.params;
  const { status, batch } = req.body;
  if (!objectIdPattern.test(id) || !orderIdPattern.test(orderId) || !['received', 'cancelled'].includes(status) ||
      (status === 'received' && (typeof batch !== 'string' || !batch.trim() || batch.length > 80))) {
    return res.status(400).json({ message: 'A valid order action and batch are required' });
  }

  try {
    const product = await Product.findById(id).select({ purchaseOrders: { $elemMatch: { _id: orderId } } }).lean();
    const order = product?.purchaseOrders?.[0];
    if (!order) return res.status(404).json({ message: 'Purchase order not found' });
    const received = status === 'received';
    const receiptBatch = received ? batch.trim() : undefined;
    if (order.status === status && (!received || order.batch === receiptBatch)) return res.json({ order });
    if (order.status !== 'open') return res.status(409).json({ message: 'Purchase order is already closed' });

    const closedAt = new Date();
    const closedBy = req.staff.name;
    const update = { $set: {
      'purchaseOrders.$.status': status,
      'purchaseOrders.$.closedAt': closedAt,
      'purchaseOrders.$.closedBy': closedBy
    } };
    if (received) {
      update.$set['purchaseOrders.$.batch'] = receiptBatch;
      update.$set.lowStockNotified = false;
      update.$set.outOfStockNotified = false;
      update.$inc = { stock: order.quantity, stockRevision: 1 };
      update.$push = {
        stockBatches: { quantity: order.quantity, batch: receiptBatch, supplier: order.supplier, receivedAt: closedAt },
        stockMovements: {
          delta: order.quantity, reason: 'received', batch: receiptBatch, supplier: order.supplier,
          staff: closedBy, purchaseOrderId: orderId, createdAt: closedAt
        }
      };
    }

    const result = await Product.updateOne({ _id: id, purchaseOrders: { $elemMatch: { _id: orderId, status: 'open' } } }, update);
    if (!result.modifiedCount) return res.status(409).json({ message: 'Purchase order status changed. Refresh to see the result.' });
    if (received) checkStockAlerts();
    return res.json({ order: { ...order, status, batch: receiptBatch, closedAt, closedBy } });
  } catch (error) { next(error); }
};
