const mongoose = require('mongoose');

const topologyChecks = new WeakMap();

async function runOrderWrite(write) {
  const connection = mongoose.connection;
  const client = connection.getClient();
  let supported = topologyChecks.get(client);
  if (!supported) {
    supported = connection.db.command({ hello: 1 })
      .then(response => Boolean(response.setName || response.msg === 'isdbgrid'));
    topologyChecks.set(client, supported);
  }
  let transactions;
  try {
    transactions = await supported;
  } catch (error) {
    topologyChecks.delete(client);
    throw error;
  }

  return transactions ? connection.transaction(write) : write(null);
}

module.exports = { runOrderWrite };
