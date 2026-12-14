const { randomUUID } = require('node:crypto');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { sendOrderPlacedEmail, sendOrderDeliveredEmail } = require('./emailService');

const leaseMs = 2 * 60 * 1000;
const maxAttempts = 5;
const defaultSenders = { confirmationEmail: sendOrderPlacedEmail, deliveryEmail: sendOrderDeliveredEmail };

async function processJob(field, send) {
  const now = new Date();
  const due = `${field}.nextAttemptAt`;
  const claimKey = `${field}.claimId`;
  const claimId = randomUUID();
  const order = await Order.findOneAndUpdate(
    { [due]: { $type: 'date', $lte: now } },
    { $set: { [due]: new Date(now.getTime() + leaseMs), [claimKey]: claimId }, $inc: { [`${field}.attempts`]: 1 } },
    { sort: { [due]: 1 }, returnDocument: 'after' }
  ).select(`+${field}`).lean();
  if (!order) return false;

  const claimedOrder = { _id: order._id, [claimKey]: claimId };
  const complete = outcome => Order.updateOne(claimedOrder, {
    $set: { [`${field}.${outcome}`]: new Date() }, $unset: { [due]: 1, [claimKey]: 1 }
  });

  const { attempts } = order[field];
  try {
    if (attempts > maxAttempts) {
      await complete('failedAt');
      return true;
    }

    const customer = await Customer.findById(order.customer).select('email name').lean();
    if (!customer?.email) {
      await complete('skippedAt');
      return true;
    }
    await send(order, customer.email, customer.name);
  } catch {
    if (attempts >= maxAttempts) {
      await complete('failedAt');
      console.error('Order email retry limit reached:', field);
    } else {
      const retryDelay = 60 * 1000 * (2 ** (attempts - 1));
      await Order.updateOne(claimedOrder, {
        $set: { [due]: new Date(Date.now() + retryDelay) }, $unset: { [claimKey]: 1 }
      });
    }
    return true;
  }

  await complete('sentAt');
  return true;
}

async function processOrderEmails(senders = defaultSenders) {
  for (let round = 0; round < 6; round += 1) {
    const [confirmation, delivery] = await Promise.all([
      processJob('confirmationEmail', senders.confirmationEmail),
      processJob('deliveryEmail', senders.deliveryEmail)
    ]);
    if (!confirmation && !delivery) break;
  }
}

module.exports = { processOrderEmails };
