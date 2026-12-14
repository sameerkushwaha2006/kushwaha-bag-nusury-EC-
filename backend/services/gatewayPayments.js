const mongoose = require('mongoose');
const GatewayPayment = require('../models/GatewayPayment');
const Order = require('../models/Order');
const { MaliBooking } = require('../models/MaliBooking');
const GardenProject = require('../models/GardenProject');
const gateway = require('./razorpaySandbox');

const validProviderOrder = value => typeof value === 'string' && /^order_[A-Za-z0-9]+$/.test(value);
const validProviderPayment = value => typeof value === 'string' && /^pay_[A-Za-z0-9]+$/.test(value);
const paid = (record, kind) => record.payments.find(row => row.kind === kind);
const gatewayReference = id => 'Razorpay test ' + id;

function charge(scope, kind, record) {
  if (!record || record.payments?.some(receipt => receipt.refundedAt)) return null;
  if (scope === 'order' && kind === 'order' && record.paymentMethod === 'razorpay_test' &&
      record.paymentStatus === 'pending' && record.orderStatus === 'placed')
    return { amount: Math.round(record.totalAmount * 100), revision: 'order' };
  if (scope === 'booking' && kind === 'advance' && record.status === 'accepted' && +record.quote.start > Date.now() && !paid(record, kind))
    return { amount: record.quote.advance, revision: record.quote.revision };
  if (scope === 'booking' && kind === 'balance' && record.status === 'completed' && !paid(record, kind))
    return { amount: record.quote.total - (paid(record, 'advance')?.amount || 0), revision: record.quote.revision };
  if (scope === 'garden' && kind === 'consultation' && record.status === 'consultation' && !paid(record, kind))
    return { amount: record.consultation.fee, revision: [record.consultation.day, record.consultation.time, record.consultation.fee].join('/') };
  if (scope === 'garden' && kind === 'advance' && record.status === 'approved' && !paid(record, kind))
    return { amount: record.quote.advance, revision: record.quote.version };
  if (scope === 'garden' && kind === 'balance' && record.status === 'in_progress' && !paid(record, kind))
    return { amount: record.quote.total - (paid(record, 'advance')?.amount || 0), revision: record.quote.version };
  return null;
}

const models = { order: Order, booking: MaliBooking, garden: GardenProject };
function subject(model, id, customer, session) {
  return model.findOne({ _id: id, customer }).session(session).lean();
}
function reject(status, message) { throw Object.assign(new Error(message), { status }); }

async function openPayment(scope, id, kind, customer) {
  const credentials = gateway.config();
  if (!credentials) reject(503, 'Sandbox payments unavailable');
  const target = await subject(models[scope], id, customer, null);
  if (!target) reject(404, 'Payment subject unavailable');
  const current = charge(scope, kind, target);
  if (!current || !Number.isSafeInteger(current.amount) || current.amount < 100)
    reject(409, 'No sandbox charge of ₹1 or more is due.');
  const identity = { scope, subject: id, kind, revision: current.revision };
  let payment;
  try {
    payment = await GatewayPayment.findOneAndUpdate(identity, {
      $setOnInsert: { customer, amount: current.amount },
    }, { returnDocument: 'after', upsert: true }).lean();
  } catch (error) {
    if (error.code !== 11000) throw error;
    payment = await GatewayPayment.findOne(identity).lean();
  }
  if (payment.state !== 'pending' || payment.amount !== current.amount) reject(409, 'This payment is being reviewed.');
  if (!payment.providerOrder) {
    const order = await gateway.request('/orders', {
      method: 'POST',
      body: JSON.stringify({ amount: payment.amount, currency: 'INR', receipt: 'KBN-' + payment._id }),
    });
    if (!validProviderOrder(order.id) || order.amount !== payment.amount || order.currency !== 'INR')
      reject(502, 'Invalid sandbox order response');
    payment = await GatewayPayment.findOneAndUpdate({ _id: payment._id, state: 'pending', providerOrder: null }, {
      $set: { providerOrder: order.id },
    }, { returnDocument: 'after' }).lean() || await GatewayPayment.findById(payment._id).lean();
  }
  if (payment.state !== 'pending') reject(409, 'Payment already recorded.');
  return { id: payment._id, key: credentials.key, orderId: payment.providerOrder, amount: payment.amount, currency: 'INR' };
}

async function applyCharge(record, payment, current, capturedAt, session) {
  const model = models[payment.scope];
  if (payment.scope === 'order') {
    return model.updateOne({ _id: record._id, orderStatus: 'placed', paymentStatus: 'pending' },
      { $set: { paymentStatus: 'paid', collectedAt: capturedAt } }, { session });
  }
  const receipt = { kind: payment.kind, method: 'razorpay_test', amount: current.amount, reference: gatewayReference(payment.providerPayment), recordedAt: capturedAt };
  const filter = { _id: record._id, status: record.status, 'payments.kind': { $ne: payment.kind } };
  if (payment.scope === 'booking') {
    filter['quote.revision'] = current.revision;
    return model.updateOne(filter, { $push: { payments: receipt } }, { session });
  }
  filter.__v = record.__v;
  return model.updateOne(filter, {
    $inc: { __v: 1 },
    $push: { payments: receipt, history: { action: payment.kind + ' received in Razorpay test mode', recordedAt: capturedAt } },
  }, { session });
}

async function capture(entity) {
  if (!validProviderOrder(entity?.order_id) || !validProviderPayment(entity.id) ||
      entity.currency !== 'INR' || entity.status !== 'captured' || entity.captured !== true || !Number.isSafeInteger(entity.amount))
    return null;
  return mongoose.connection.transaction(async session => {
    const intent = await GatewayPayment.findOne({ providerOrder: entity.order_id }).session(session);
    if (!intent || intent.state !== 'pending') return intent;
    if (entity.amount !== intent.amount) reject(409, 'Sandbox capture amount does not match.');
    intent.providerPayment = entity.id;
    intent.capturedAt = new Date();
    const target = await subject(models[intent.scope], intent.subject, intent.customer, session);
    const current = charge(intent.scope, intent.kind, target);
    if (current?.amount === intent.amount && current.revision === intent.revision) {
      const write = await applyCharge(target, intent, current, intent.capturedAt, session);
      intent.applied = write.modifiedCount === 1;
    }
    intent.state = intent.applied ? 'paid' : 'review';
    if (!intent.applied) intent.reason = 'Capture no longer matches an outstanding charge.';
    await intent.save({ session });
    return intent;
  });
}

function presentation(intent) {
  return {
    id: intent._id, subject: intent.subject, scope: intent.scope, kind: intent.kind, amount: intent.amount,
    state: intent.state, reason: intent.reason, capturedAt: intent.capturedAt, refundStatus: intent.refund?.status,
  };
}


async function recordRefund(entity) {
  if (!validProviderPayment(entity?.payment_id) || typeof entity.id !== 'string' || !/^rfnd_[A-Za-z0-9]+$/.test(entity.id) ||
      entity.status !== 'processed' || !Number.isSafeInteger(entity.amount)) return null;
  return mongoose.connection.transaction(async session => {
    const intent = await GatewayPayment.findOne({ providerPayment: entity.payment_id }).session(session);
    if (!intent || intent.state === 'refunded' || intent.amount !== entity.amount) return intent;
    if (intent.applied && intent.scope === 'order') {
      const order = await Order.findById(intent.subject).session(session);
      if (order) {
        order.paymentStatus = 'refunded';
        order.refundedAt = new Date();
        if (order.returnRequest?.status) order.returnRequest.status = 'refunded';
        await order.save({ session });
      }
    } else if (intent.applied) {
      const reference = gatewayReference(intent.providerPayment);
      await models[intent.scope].updateOne({ _id: intent.subject, 'payments.reference': reference }, {
        $inc: { __v: 1 },
        $set: { 'payments.$.refundedAt': new Date() },
      }, { session });
    }
    intent.refund.id = entity.id;
    intent.refund.status = 'processed';
    intent.state = 'refunded';
    await intent.save({ session });
    return intent;
  });
}

async function refundTestPayment(id, owner) {
  let intent = await GatewayPayment.findById(id);
  if (!intent || !validProviderPayment(intent.providerPayment)) reject(404, 'Sandbox payment unavailable');
  if (intent.state === 'refunded' || intent.refund?.id) return intent;
  if (intent.applied) {
    if (intent.scope !== 'order') reject(409, 'This applied service charge requires manual reconciliation.');
    const order = await Order.findById(intent.subject).select('orderStatus returnRequest').lean();
    if (!order || (order.orderStatus !== 'cancelled' && order.returnRequest?.status !== 'requested'))
      reject(409, 'A cancelled order or requested return is required.');
  }
  intent = await GatewayPayment.findOneAndUpdate({ _id: id, state: { $in: ['paid', 'review'] }, 'refund.status': null }, {
    $set: { 'refund.requestedAt': new Date(), 'refund.requestedBy': owner, 'refund.status': 'requested' },
  }, { returnDocument: 'after' });
  if (!intent) reject(409, 'Refund already requested. Reconcile it before retrying.');
  const refund = await gateway.request('/payments/' + intent.providerPayment + '/refund', {
    method: 'POST',
    headers: { 'X-Refund-Idempotency': String(intent._id) },
    body: JSON.stringify({ amount: intent.amount, receipt: 'KBN-' + intent._id }),
  });
  if (refund.payment_id !== intent.providerPayment || refund.amount !== intent.amount || !/^rfnd_[A-Za-z0-9]+$/.test(refund.id || ''))
    reject(502, 'Invalid sandbox refund response.');
  if (refund.status === 'processed') return recordRefund(refund);
  return await GatewayPayment.findOneAndUpdate({ _id: id, 'refund.status': 'requested' }, {
    $set: { 'refund.id': refund.id, 'refund.status': refund.status === 'failed' ? 'failed' : 'pending' },
  }, { returnDocument: 'after' }) || intent;
}

async function reconcile(id) {
  const intent = await GatewayPayment.findById(id);
  if (!intent?.providerOrder) reject(404, 'Sandbox payment unavailable');
  if (intent.state === 'refunded') return intent;
  if (intent.state === 'pending') {
    const { items } = await gateway.request('/orders/' + intent.providerOrder + '/payments');
    const entity = items?.find(entry => entry.status === 'captured' && entry.amount === intent.amount && entry.order_id === intent.providerOrder);
    return entity ? (await capture(entity)) || intent : intent;
  }
  if (intent.refund?.status) {
    const { items } = await gateway.request('/payments/' + intent.providerPayment + '/refunds');
    const entity = items?.find(entry => entry.status === 'processed' && entry.amount === intent.amount && entry.payment_id === intent.providerPayment);
    if (entity) return (await recordRefund(entity)) || intent;
  }
  return intent;
}

module.exports = { openPayment, capture, recordRefund, refundTestPayment, reconcile, presentation };
