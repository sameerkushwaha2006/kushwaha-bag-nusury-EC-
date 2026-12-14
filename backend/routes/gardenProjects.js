const express = require('express');
const multer = require('multer');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const GardenProject = require('../models/GardenProject');
const { WorkTask } = require('../models/WorkTask');
const { MaliBooking } = require('../models/MaliBooking');
const Staff = require('../models/Staff');
const { withStaffDay, conflictingVisits } = require('../utils/staffSchedule');
const { normalizePhoto } = require('../config/cloudinary');
const { isRupeeAmount } = require('../utils/money');

const customer = express.Router();
const ops = express.Router();
const upload = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 3, fields: 9, fieldSize: 4096 },
}).array('photos', 3);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const text = (value, limit, required = true) =>
  typeof value === 'string' && value.trim().length <= limit && (!required || value.trim().length > 0);
const amount = value => isRupeeAmount(value) && value <= 10000000;
const paise = rupees => Math.round(rupees * 100);
const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const currentTime = () => new Date(Date.now() + 330 * 60000).toISOString().slice(11, 16);
function dayValid(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value && value >= today();
}

function present(record, internal) {
  const { _id, location, contact, requirements, space, gardenType, plants, budget, targetDate, photoCount,
    status, consultation, quote, payments, work, updates, costs, invoice } = record;
  const receipts = payments.map(({ kind, method, amount, reference, recordedAt, refundedAt }) => ({ kind, method, amount, reference, recordedAt, refundedAt }));
  const collected = receipts.reduce((sum, row) => sum + (row.refundedAt ? 0 : row.amount), 0);
  const costTotal = costs.reduce((sum, row) => sum + row.amount, 0);
  return {
    _id, location, contact, requirements, space, gardenType, plants, budget, targetDate, photoCount,
    status, consultation, quote, payments: receipts, invoice, collected,
    work: work.map(({ day, title, materials }) => ({ day, title, ...(internal && { materials }) })),
    updates: updates.map(({ message, recordedAt }) => ({ message, recordedAt })),
    ...(internal && { costs, costTotal, cashMargin: collected - costTotal }),
  };
}

function projects(own) {
  return wrap(async (req, res) => {
    if (req.query.before && !id(req.query.before)) return fail(res, 400, 'Invalid page cursor');
    const results = await GardenProject.find({
      ...(own && { customer: req.customer._id }), ...(req.query.before && { _id: { $lt: req.query.before } }),
    }).sort({ _id: -1 }).limit(21).lean();
    res.json({ projects: results.slice(0, 20).map(project => present(project, !own)), next: results[20] ? results[19]._id : null });
  });
}

function load(own, image = false) {
  return wrap(async (req, res, next) => {
    if (!id(req.params.id)) return fail(res, 404, 'Garden project unavailable');
    const query = GardenProject.findOne({ _id: req.params.id, ...(own && { customer: req.customer._id }) });
    if (image) query.select('+photos');
    req.project = await query.lean();
    if (!req.project) return fail(res, 404, 'Garden project unavailable');
    next();
  });
}

const actor = req => ({ actor: (req.owner || req.manager || req.customer)._id, recordedAt: new Date() });
function write(req, action, update, session) {
  return GardenProject.findOneAndUpdate({ _id: req.project._id, __v: req.project.__v }, {
    ...update,
    $inc: { __v: 1 },
    $push: { ...update.$push, history: { action, ...actor(req) } },
  }, { returnDocument: 'after', session }).lean();
}
function result(req, res, project) {
  if (!project) return fail(res, 409, 'The project changed. Reload and try again.');
  res.json({ project: present(project, !req.customer) });
}
function image(req, res) {
  const index = Number(req.params.index);
  const photo = /^\d$/.test(req.params.index) && req.project.photos?.[index];
  if (!photo) return fail(res, 404, 'Photo unavailable');
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  res.type('image/webp').send(photo.buffer || photo);
}

customer.get('/', projects(true));
ops.get('/', projects(false));
customer.get('/:id/photos/:index', load(true, true), image);
ops.get('/:id/photos/:index', load(false, true), image);
customer.post('/', upload, wrap(async (req, res) => {
  const { location, contact, requirements, space, gardenType, plants = '', budget, targetDate } = req.body;
  if (!text(location, 500) || !text(contact, 30) || !text(requirements, 1200) || !text(space, 120) ||
      !text(gardenType, 120) || !text(plants, 500, false) || !/^\d{1,8}(\.\d{1,2})?$/.test(budget || '') ||
      !amount(Number(budget)) || !dayValid(targetDate))
    return fail(res, 400, 'Check the address, garden details, budget and target date.');
  let photos;
  try { photos = await Promise.all((req.files || []).map(file => normalizePhoto(file.buffer))); }
  catch { return fail(res, 400, 'One of the site photos is invalid.'); }
  const project = await GardenProject.create({
    customer: req.customer._id, location: location.trim(), contact: contact.trim(), requirements: requirements.trim(),
    space: space.trim(), gardenType: gardenType.trim(), plants: plants.trim(), budget: paise(Number(budget)),
    targetDate, photos, photoCount: photos.length, history: [{ action: 'requested', ...actor(req) }],
  });
  res.status(201).json({ project: present(project, false) });
}));
ops.get('/assignees', wrap(async (_req, res) => {
  res.json({ staff: await Staff.find({ isActive: true }).select('name').sort({ name: 1 }).limit(100).lean() });
}));
ops.post('/:id/consultation', load(false), wrap(async (req, res) => {
  const { day, time, fee, notes = '' } = req.body;
  const project = req.project;
  if (!dayValid(day) || typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      (day === today() && time <= currentTime()) || !amount(fee) || !text(notes, 1000, false))
    return fail(res, 400, 'Choose a future consultation time in IST and a valid fee.');
  if (!['requested', 'consultation'].includes(project.status) ||
      (project.payments.some(row => row.kind === 'consultation') && project.consultation.fee !== paise(fee)))
    return fail(res, 409, 'The paid consultation fee is locked.');
  result(req, res, await write(req, 'consultation scheduled', { $set: { status: 'consultation', consultation: { day, time, fee: paise(fee), notes: notes.trim() } } }));
}));
ops.post('/:id/review', load(false), wrap(async (req, res) => {
  const { notes } = req.body;
  const project = req.project;
  if (!text(notes, 1200)) return fail(res, 400, 'Enter the site review findings.');
  if (project.status !== 'consultation' || (project.consultation.fee && !project.payments.some(row => row.kind === 'consultation' && !row.refundedAt)))
    return fail(res, 409, 'Schedule the consultation and record any consultation fee first.');
  result(req, res, await write(req, 'site reviewed', { $set: { status: 'reviewed', 'consultation.review': notes.trim() } }));
}));
ops.post('/:id/quote', load(false), wrap(async (req, res) => {
  const { scope, materials, labour, transport, advance } = req.body;
  if (!['reviewed', 'quoted'].includes(req.project.status)) return fail(res, 409, 'A site review is required before quoting.');
  if (!text(scope, 1600) || ![materials, labour, transport, advance].every(amount))
    return fail(res, 400, 'Enter the scope, price breakdown and advance.');
  const total = paise(materials) + paise(labour) + paise(transport);
  if (total <= 0 || paise(advance) > total) return fail(res, 400, 'The advance cannot exceed the quote total.');
  result(req, res, await write(req, 'quote issued', {
    $set: { status: 'quoted', quote: {
      version: randomUUID(), scope: scope.trim(), materials: paise(materials), labour: paise(labour),
      transport: paise(transport), total, advance: paise(advance),
    } },
  }));
}));
customer.post('/:id/approve', load(true), wrap(async (req, res) => {
  if (req.project.status !== 'quoted' || req.body.version !== req.project.quote.version)
    return fail(res, 409, 'Review the current quote first.');
  result(req, res, await write(req, 'quote approved', { $set: { status: 'approved' } }));
}));
ops.post('/:id/payments', load(false), wrap(async (req, res) => {
  const { kind, reference, method = 'offline_unspecified' } = req.body;
  if (!['cash', 'offline_upi', 'offline_unspecified'].includes(method)) return fail(res, 400, 'Invalid offline payment method.');
  const { status, consultation, quote, payments } = req.project;
  if (!['consultation', 'advance', 'balance'].includes(kind) || !text(reference, 120))
    return fail(res, 400, 'Enter an offline payment type and reference.');
  if (payments.some(payment => payment.refundedAt)) return fail(res, 409, 'A refund needs reconciliation.');
  const charges = {
    consultation: status === 'consultation' ? consultation.fee : 0,
    advance: status === 'approved' ? quote.advance : 0,
    balance: status === 'in_progress' ? quote.total - (payments.find(row => row.kind === 'advance')?.amount || 0) : 0,
  };
  if (!charges[kind] || payments.some(row => row.kind === kind))
    return fail(res, 409, 'No payment is due for this step.');
  result(req, res, await write(req, kind + ' received', {
    $push: { payments: { kind, method, amount: charges[kind], reference: reference.trim(), ...actor(req) } },
  }));
}));
ops.post('/:id/work', load(false), wrap(async (req, res) => {
  const { staffId, day, title, materials = '' } = req.body;
  const { status, quote, payments, location, contact, work } = req.project;
  if (!id(staffId) || !dayValid(day) || !text(title, 120) || !text(materials, 1000, false))
    return fail(res, 400, 'Check the Mali, work date, title and materials.');
  if (!['approved', 'in_progress'].includes(status) || (quote.advance && !payments.some(row => row.kind === 'advance' && !row.refundedAt)))
    return fail(res, 409, 'Confirm the quote and collect the advance first.');
  if (work.length >= 150) return fail(res, 409, 'This project has reached its work assignment limit.');
  const project = await withStaffDay(staffId, day, async session => {
    if (!await Staff.exists({ _id: staffId, isActive: true }).session(session) ||
        await MaliBooking.exists(conflictingVisits(staffId, day)).session(session) ||
        await WorkTask.exists({ assignedTo: staffId, day, status: { $ne: 'cancelled' }, kind: { $ne: 'stock_issue' } }).session(session))
      return null;
    const task = new mongoose.Types.ObjectId();
    const record = await write(req, 'project work assigned', {
      $set: { status: 'in_progress' }, $push: { work: { task, day, title: title.trim(), materials: materials.trim() } },
    }, session);
    if (!record) return null;
    await WorkTask.create([{
      _id: task, title: title.trim(), kind: 'garden_visit', day, assignedTo: staffId, project: record._id,
      details: (location + '\nContact ' + contact + '\n' + materials.trim()).slice(0, 1000),
      history: [{ actor: actor(req).actor, actorRole: req.owner ? 'owner' : 'manager', status: 'assigned', time: new Date() }],
    }], { session });
    return record;
  });
  if (!project) return fail(res, 409, 'The project changed or the Mali is unavailable.');
  result(req, res, project);
}));
ops.post('/:id/updates', load(false), wrap(async (req, res) => {
  const { message } = req.body;
  if (!text(message, 1500)) return fail(res, 400, 'Enter a progress update.');
  if (req.project.status !== 'in_progress' || req.project.updates.length >= 300)
    return fail(res, 409, 'Progress can only be recorded for active projects with update capacity.');
  result(req, res, await write(req, 'progress recorded', { $push: { updates: { message: message.trim(), ...actor(req) } } }));
}));
ops.post('/:id/costs', load(false), wrap(async (req, res) => {
  const { kind, rupees, reference, key } = req.body;
  if (!['materials', 'labour', 'transport'].includes(kind) || !amount(rupees) || !rupees || !text(reference, 120) ||
      typeof key !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(key)) return fail(res, 400, 'Enter a valid cost and reference.');
  const existing = req.project.costs.find(row => row.key === key);
  if (existing) {
    if (existing.kind !== kind || existing.amount !== paise(rupees) || existing.reference !== reference.trim())
      return fail(res, 409, 'This cost reference has already been used.');
    return result(req, res, req.project);
  }
  if (!['approved', 'in_progress', 'completed'].includes(req.project.status) || req.project.costs.length >= 500)
    return fail(res, 409, 'This project cannot accept another cost entry.');
  result(req, res, await write(req, 'cost recorded', {
    $push: { costs: { kind, amount: paise(rupees), reference: reference.trim(), key, ...actor(req) } },
  }));
}));
ops.post('/:id/complete', load(false), wrap(async (req, res) => {
  const { _id, quote, payments, status, work } = req.project;
  if (status !== 'in_progress') return fail(res, 409, 'Only an active project can be completed.');
  const paid = payments.filter(row => row.kind !== 'consultation' && !row.refundedAt).reduce((sum, row) => sum + row.amount, 0);
  if (paid !== quote.total) return fail(res, 409, 'Record the remaining balance first.');
  const completed = await WorkTask.countDocuments({ _id: { $in: work.map(row => row.task) }, project: _id, status: 'completed' });
  if (completed !== work.length) return fail(res, 409, 'Finish all assigned work first.');
  result(req, res, await write(req, 'project completed', {
    $set: { status: 'completed', invoice: { number: 'GARDEN-' + _id, issuedAt: new Date() } },
  }));
}));

module.exports = { projectCustomer: customer, projectOperations: ops };
