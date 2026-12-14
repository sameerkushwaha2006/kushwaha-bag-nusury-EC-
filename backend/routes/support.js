const express = require('express');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const Customer = require('../models/Customer');
const Owner = require('../models/Owner');
const Ticket = require('../models/SupportTicket');
const { answerQuestion } = require('../services/supportKnowledge');
const email = require('../utils/emailService');

const customer = express.Router();
const ops = express.Router();
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const sane = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const newId = () => new mongoose.Types.ObjectId();

const askLimit = rateLimit({
  windowMs: 60000, limit: 15, keyGenerator: req => String(req.customer._id),
  standardHeaders: 'draft-7', legacyHeaders: false,
});
const ticketLimit = rateLimit({
  windowMs: 15 * 60000, limit: 10, keyGenerator: req => String(req.customer._id),
  standardHeaders: 'draft-7', legacyHeaders: false,
});

function view(ticket, internal) {
  const { _id, question, summary, assistantAnswer, status, messages, lastReplyAt, customerReadAt, createdAt, updatedAt, notices } = ticket;
  return {
    _id, question, summary, assistantAnswer, status, createdAt, updatedAt, lastReplyAt,
    unread: Boolean(lastReplyAt && (!customerReadAt || lastReplyAt > customerReadAt)),
    messages: messages.map(({ _id, role, text, time }) => ({ _id, role, text, time })),
    ...(internal && { notices }),
  };
}

async function sendNotice(ticket, notice) {
  const claim = await Ticket.updateOne({ _id: ticket._id, notices: { $elemMatch: { _id: notice._id, state: { $in: ['pending', 'failed'] } } } }, {
    $set: { 'notices.$.state': 'sending' },
  });
  if (!claim.modifiedCount) return;
  let state = 'failed';
  try {
    const recipient = notice.audience === 'customer'
      ? await Customer.findOne({ _id: ticket.customer, isEmailVerified: true, isActive: { $ne: false } }).select('email').lean()
      : process.env.SUPPORT_RECIPIENT
        ? { email: process.env.SUPPORT_RECIPIENT } : await Owner.findOne().sort({ _id: 1 }).select('email').lean();
    state = await email.sendSupportEmail(recipient?.email, ticket._id, notice.audience);
  } catch {
    console.error('Support notification failed', { audience: notice.audience });
  }
  await Ticket.updateOne({ _id: ticket._id, 'notices._id': notice._id }, { $set: { 'notices.$.state': state } });
}
function notify(ticket, notice) {
  void sendNotice(ticket, notice).catch(() => console.error('Support notification state could not be saved'));
}

const scope = (req, own) => ({ _id: req.params.id, ...(own && { customer: req.customer._id }) });
function list(own) {
  return wrap(async (req, res) => {
    const { before, status } = req.query;
    if (before && !id(before)) return fail(res, 400, 'Invalid page cursor.');
    const found = await Ticket.find({
      ...(own && { customer: req.customer._id }), ...(before && { _id: { $lt: before } }),
      ...(['open', 'answered', 'resolved'].includes(status) && { status }),
    }).select('-messages -notices').sort({ _id: -1 }).limit(31).lean();
    res.json({
      tickets: found.slice(0, 30).map(ticket => view({ ...ticket, messages: [] }, !own)),
      next: found[30] ? found[29]._id : null,
    });
  });
}

customer.post('/ask', askLimit, wrap(async (req, res) => {
  if (!sane(req.body.question, 500)) return fail(res, 400, 'Enter a question up to 500 characters.');
  const answer = await answerQuestion(req.body.question.trim());
  res.json({ answer, needsHuman: !answer });
}));
customer.get('/', list(true));
ops.get('/', list(false));
customer.post('/', ticketLimit, wrap(async (req, res) => {
  const { question, key } = req.body;
  if (!sane(question, 500) || typeof key !== 'string' || !/^[a-zA-Z0-9_-]{16,100}$/.test(key))
    return fail(res, 400, 'Enter the support question and a valid request key.');
  const text = question.trim();
  const identity = { customer: req.customer._id, key };
  const existing = await Ticket.findOne(identity).lean();
  if (existing) {
    if (existing.question !== text) return fail(res, 409, 'The ticket key was already used.');
    return res.json({ ticket: view(existing, false) });
  }
  const notice = { _id: newId(), audience: 'owner', state: 'pending', time: new Date() };
  try {
    const ticket = await Ticket.create({
      ...identity, question: text, summary: text.replace(/\s+/g, ' ').slice(0, 160),
      assistantAnswer: await answerQuestion(text) || undefined,
      messages: [{ role: 'customer', actor: req.customer._id, text, time: new Date() }],
      notices: [notice],
    });
    notify(ticket, notice);
    res.status(201).json({ ticket: view(ticket, false) });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const retry = await Ticket.findOne(identity).lean();
    if (!retry || retry.question !== text) return fail(res, 409, 'The ticket key was already used.');
    res.json({ ticket: view(retry, false) });
  }
}));

function details(own) {
  return wrap(async (req, res) => {
    if (!id(req.params.id)) return fail(res, 404, 'Support ticket unavailable.');
    const ticket = await Ticket.findOne(scope(req, own)).lean();
    if (!ticket) return fail(res, 404, 'Support ticket unavailable.');
    res.json({ ticket: view(ticket, !own) });
  });
}
customer.get('/:id', details(true));
ops.get('/:id', details(false));
customer.post('/:id/read', wrap(async (req, res) => {
  if (!id(req.params.id)) return fail(res, 404, 'Support ticket unavailable.');
  const marker = typeof req.body.lastReplyAt === 'string' ? new Date(req.body.lastReplyAt) : null;
  if (!marker || !Number.isFinite(+marker) || marker > new Date()) return fail(res, 400, 'Invalid read marker.');
  const ticket = await Ticket.findOneAndUpdate({
    ...scope(req, true), lastReplyAt: { $gte: marker },
  }, { $max: { customerReadAt: marker } }, { returnDocument: 'after', timestamps: false }).lean();
  if (!ticket) return fail(res, 404, 'Support ticket unavailable.');
  res.json({ ticket: view(ticket, false) });
}));

function reply(own) {
  return wrap(async (req, res) => {
    if (!id(req.params.id)) return fail(res, 404, 'Support ticket unavailable.');
    if (!sane(req.body.text, 2000)) return fail(res, 400, 'Enter a reply up to 2000 characters.');
    const role = own ? 'customer' : req.owner ? 'owner' : 'manager';
    const time = new Date();
    const message = { _id: newId(), role, actor: req[role]._id, text: req.body.text.trim(), time };
    const notice = { _id: newId(), audience: own ? 'owner' : 'customer', state: 'pending', time, message: message._id };
    const ticket = await Ticket.findOneAndUpdate({
      ...scope(req, own), status: { $ne: 'resolved' }, 'messages.199': { $exists: false },
    }, {
      $set: own ? { status: 'open' } : { status: 'answered', lastReplyAt: time },
      $push: { messages: message, notices: notice },
    }, { returnDocument: 'after' }).lean();
    if (!ticket) return fail(res, 409, 'The ticket is unavailable, resolved or at its message limit.');
    notify(ticket, notice);
    res.json({ ticket: view(ticket, !own) });
  });
}
customer.post('/:id/reply', ticketLimit, reply(true));
ops.post('/:id/reply', reply(false));
ops.post('/:id/resolve', wrap(async (req, res) => {
  if (!id(req.params.id)) return fail(res, 404, 'Support ticket unavailable.');
  const actor = req.owner || req.manager;
  const ticket = await Ticket.findOneAndUpdate({
    ...scope(req, false), status: 'answered',
  }, { $set: { status: 'resolved' }, $push: { messages: {
    role: req.owner ? 'owner' : 'manager', actor: actor._id, text: 'Ticket resolved.', time: new Date(),
  } } }, { returnDocument: 'after' }).lean();
  if (!ticket) return fail(res, 409, 'Reply to the customer before resolving the ticket.');
  res.json({ ticket: view(ticket, true) });
}));
ops.post('/:id/notices/:notice/retry', wrap(async (req, res) => {
  if (!req.owner) return fail(res, 403, 'Owner access required.');
  if (!id(req.params.id) || !id(req.params.notice)) return fail(res, 404, 'Notice unavailable.');
  const ticket = await Ticket.findById(req.params.id);
  const notice = ticket?.notices.id(req.params.notice);
  if (!notice || !['pending', 'failed'].includes(notice.state)) return fail(res, 409, 'Notice is not awaiting delivery.');
  await sendNotice(ticket, notice);
  res.json({ ticket: view(await Ticket.findById(ticket._id).lean(), true) });
}));

module.exports = { supportCustomer: customer, supportOperations: ops };
