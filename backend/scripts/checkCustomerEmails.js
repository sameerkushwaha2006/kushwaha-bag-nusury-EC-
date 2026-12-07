// Read-only deployment preflight. Outputs counts only, including on failure.
const mongoose = require('mongoose');
const Customer = require('../models/Customer');

async function checkCustomerEmails(collection) {
  const [summary] = await collection.aggregate([
    { $match: { email: { $type: 'string' } } },
    { $project: { email: 1, normalized: { $toLower: { $trim: { input: '$email' } } } } },
    { $group: {
      _id: '$normalized', records: { $sum: 1 },
      nonCanonical: { $sum: { $cond: [{ $ne: ['$email', '$normalized'] }, 1, 0] } },
    } },
    { $group: {
      _id: null,
      collisions: { $sum: { $cond: [{ $gt: ['$records', 1] }, 1, 0] } },
      nonCanonical: { $sum: '$nonCanonical' },
      emptyStrings: { $sum: { $cond: [{ $eq: ['$_id', ''] }, '$records', 0] } },
    } },
    { $project: { _id: 0 } },
  ]).toArray();
  return summary || { collisions: 0, nonCanonical: 0, emptyStrings: 0 };
}

async function main() {
  require('dotenv').config();
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
  const counts = await checkCustomerEmails(Customer.collection);
  console.log(JSON.stringify(counts));
  if (Object.values(counts).some(Boolean)) process.exitCode = 2;
}

if (require.main === module) {
  main().catch(() => { console.error('Preflight failed'); process.exitCode = 1; }).finally(() => mongoose.disconnect());
}
module.exports = { checkCustomerEmails };
