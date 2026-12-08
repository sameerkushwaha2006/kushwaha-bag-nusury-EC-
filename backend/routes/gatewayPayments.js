const express = require('express');
const mongoose = require('mongoose');
const GatewayPayment = require('../models/GatewayPayment');
const gateway = require('../services/razorpaySandbox');
const { openPayment, capture, recordRefund, refundTestPayment, reconcile, presentation } = require('../services/gatewayPayments');

const customer = express.Router();
const owner = express.Router();
const wrap = fn => async (req, res, next) => {
  try { await fn(req, res, next); }
  catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    next(error);
  }
};
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);

const webhook = wrap(async (req, res) => {
  const settings = gateway.config();
  if (!settings) return res.sendStatus(503);
  if (!Buffer.isBuffer(req.body) || !gateway.signed(req.body, req.get('X-Razorpay-Signature'), settings.webhook)) return res.sendStatus(401);
  let payload;
  try { payload = JSON.parse(req.body.toString('utf8')); }
  catch { return res.sendStatus(400); }
  if (payload?.event === 'payment.captured') await capture(payload.payload?.payment?.entity);
  if (payload?.event === 'refund.processed') await recordRefund(payload.payload?.refund?.entity);
  res.sendStatus(200);
});

customer.get('/config', (_req, res) => res.json({ enabled: Boolean(gateway.config()) }));
customer.post('/:scope/:id/:kind', wrap(async (req, res) => {
  const { scope, kind, id: target } = req.params;
  if (!id(target) || !['order', 'booking', 'garden'].includes(scope) || !['order', 'advance', 'balance', 'consultation'].includes(kind))
    return res.status(400).json({ message: 'Invalid payment subject.' });
  res.json({ checkout: await openPayment(scope, target, kind, req.customer._id) });
}));
customer.get('/:id', wrap(async (req, res) => {
  if (!id(req.params.id)) return res.sendStatus(404);
  const intent = await GatewayPayment.findOne({ _id: req.params.id, customer: req.customer._id }).lean();
  if (!intent) return res.sendStatus(404);
  res.json({ payment: presentation(intent) });
}));
owner.get('/', wrap(async (req, res) => {
  if (req.query.before && !id(req.query.before)) return res.sendStatus(400);
  const filter = { ...(req.query.before && { _id: { $lt: req.query.before } }) };
  if (['pending', 'paid', 'review', 'refunded'].includes(req.query.state)) filter.state = req.query.state;
  const results = await GatewayPayment.find(filter).sort({ _id: -1 }).limit(51).lean();
  res.json({ payments: results.slice(0, 50).map(presentation), next: results.length > 50 ? results[49]._id : null });
}));
owner.post('/:id/reconcile', wrap(async (req, res) => {
  if (!id(req.params.id)) return res.sendStatus(404);
  res.json({ payment: presentation(await reconcile(req.params.id)) });
}));
owner.post('/:id/refund', wrap(async (req, res) => {
  if (!id(req.params.id)) return res.sendStatus(404);
  if (!gateway.config()) return res.status(503).json({ message: 'Sandbox payments unavailable' });
  res.json({ payment: presentation(await refundTestPayment(req.params.id, req.owner._id)) });
}));

module.exports = { customerPayments: customer, ownerPayments: owner, razorpayWebhook: webhook };
