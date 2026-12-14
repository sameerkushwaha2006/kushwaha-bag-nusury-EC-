const RestockAlert = require('../models/RestockAlert');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const { sendRestockEmail } = require('./emailService');

async function sendRestockAlerts() {
  if (!process.env.BREVO_API_KEY) return;
  const now = new Date();
  const available = { $or: [{ claimedUntil: { $exists: false } }, { claimedUntil: { $lt: now } }] };
  const alerts = await RestockAlert.aggregate([
    { $match: available },
    { $lookup: { from: Product.collection.name, localField: 'product', foreignField: '_id', as: 'plant' } },
    { $match: { plant: { $elemMatch: { stock: { $gt: 0 }, isActive: true } } } },
    { $sort: { createdAt: 1 } },
    { $limit: 25 },
    { $project: { product: 1, customer: 1, name: { $arrayElemAt: ['$plant.name', 0] } } }
  ]);

  for (const alert of alerts) {
    const claimedUntil = new Date(Date.now() + 30 * 60 * 1000);
    const claim = await RestockAlert.findOneAndUpdate({ _id: alert._id, ...available }, { claimedUntil }, { returnDocument: 'after' });
    if (!claim) continue;
    try {
      const customer = await Customer.findOne({ _id: alert.customer, isEmailVerified: true, isBlocked: false, isActive: true }).select('email');
      if (customer?.email) await sendRestockEmail(customer.email, alert.name);
      await RestockAlert.deleteOne({ _id: claim._id, claimedUntil });
    } catch {
      console.error('Restock email failed. The subscription will retry after the claim expires.');
    }
  }
}

module.exports = { sendRestockAlerts };
