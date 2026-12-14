const { randomUUID } = require('node:crypto');
const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const Staff = require('../models/Staff');
const { WorkTask } = require('../models/WorkTask');
const { MaliService, MaliBooking } = require('../models/MaliBooking');
const { withStaffDay, conflictingVisits } = require('../utils/staffSchedule');
const { normalizePhoto } = require('../config/cloudinary');
const { preliminaryCare } = require('../utils/preliminaryPlantCare');
const { isRupeeAmount } = require('../utils/money');

const customer = express.Router();
const operations = express.Router();
const clinicians = express.Router();
const doctor = req => req.consultation === true;
const scope = (req, snapshot = false) => ({
  [snapshot ? 'service.consultationMode' : 'consultationMode']: { $exists: doctor(req) },
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8, fieldSize: 4096 },
}).single('photo');
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const id = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const text = (value, max, required = false) =>
  typeof value === 'string' && value.trim().length <= max && (!required || value.trim().length > 0);
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const minutes = 60000;

function slot(value, duration, travel) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const wall = new Date(value + ':00Z');
  if (!Number.isFinite(+wall) || wall.toISOString().slice(0, 16) !== value) return null;
  const clock = wall.getUTCHours() * 60 + wall.getUTCMinutes();
  const start = new Date(+wall - 330 * minutes);
  if (+start <= Date.now() || clock - travel < 0 || clock + duration + travel > 1440) return null;
  return { start, day: value.slice(0, 10), from: new Date(+start - travel * minutes), until: new Date(+start + (duration + travel) * minutes) };
}

function view(record, internal) {
  const { _id, service, location, contact, requirements, plantHistory, followUpFor, verifiedCare,
    preferred, hasPhoto, status, quote, payments, assignment, invoice, feedback } = record;
  return {
    _id, service, location, contact, requirements, plantHistory, followUpFor, preferred, hasPhoto, status, quote, invoice, feedback,
    ...(verifiedCare?.verifiedAt && { verifiedCare: {
      diagnosis: verifiedCare.diagnosis, treatment: verifiedCare.treatment, verifiedAt: verifiedCare.verifiedAt,
    } }),
    payments: (payments || []).map(({ kind, method, amount, reference, recordedAt, refundedAt }) => ({ kind, method, amount, reference, recordedAt, refundedAt })),
    ...(internal && { assignment }),
  };
}

function load(own) {
  return wrap(async (req, res, next) => {
    if (!id(req.params.id)) return fail(res, 404, 'Booking unavailable');
    const filter = { _id: req.params.id, ...scope(req, true), ...(own && { customer: req.customer._id }) };
    req.booking = await MaliBooking.findOne(filter).select(req.path.endsWith('/photo') ? '+photo' : '').lean();
    if (!req.booking) return fail(res, 404, 'Booking unavailable');
    next();
  });
}

function photo(req, res) {
  if (!req.booking.photo) return fail(res, 404, 'Photo unavailable');
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  res.type('image/webp').send(req.booking.photo.buffer || req.booking.photo);
}

async function change(req, res, conditions, update) {
  const booking = await MaliBooking.findOneAndUpdate({ _id: req.booking._id, ...conditions }, update, { returnDocument: 'after' }).lean();
  if (!booking) return fail(res, 409, 'Booking changed. Reload and try again.');
  res.json({ booking: view(booking, Boolean(req.owner || req.manager)) });
}

function list(own) {
  return wrap(async (req, res) => {
    if (req.query.before && !id(req.query.before)) return fail(res, 400, 'Invalid page cursor');
    const filter = {
      ...scope(req, true),
      ...(own && { customer: req.customer._id }),
      ...(req.query.before && { _id: { $lt: req.query.before } }),
    };
    const query = MaliBooking.find(filter).sort({ _id: -1 }).limit(31);
    if (!own) query.populate('assignment.staff', 'name');
    const records = await query.lean();
    res.json({ bookings: records.slice(0, 30).map(record => view(record, !own)), next: records.length > 30 ? records[29]._id : null });
  });
}

customer.get('/services', wrap(async (req, res) => {
  res.json({ services: await MaliService.find({ ...scope(req), active: true }).sort({ name: 1 }).lean() });
}));
operations.get('/services', wrap(async (req, res) => {
  res.json({ services: await MaliService.find(scope(req)).sort({ name: 1 }).lean() });
}));
customer.get('/preliminary', (req, res) => {
  if (!doctor(req)) return fail(res, 404, 'Consultation unavailable');
  const guidance = preliminaryCare(req.query.symptom);
  if (!guidance) return fail(res, 400, 'Select a plant symptom.');
  res.json({ guidance });
});
operations.get('/experts', wrap(async (req, res) => {
  if (!req.owner || !doctor(req)) return fail(res, 403, 'Owner access required');
  res.json({ staff: await Staff.find({ isActive: true }).select('name plantDoctor').sort({ name: 1 }).limit(100).lean() });
}));
operations.patch('/experts/:id', wrap(async (req, res) => {
  if (!req.owner || !doctor(req)) return fail(res, 403, 'Owner access required');
  if (!id(req.params.id) || typeof req.body.qualified !== 'boolean') return fail(res, 400, 'Invalid credential confirmation.');
  const change = await Staff.updateOne({ _id: req.params.id, isActive: true }, {
    $set: { plantDoctor: req.body.qualified, plantDoctorChangedBy: req.owner._id, plantDoctorChangedAt: new Date() },
  });
  if (!change.matchedCount) return fail(res, 404, 'Staff account unavailable');
  res.json({ success: true });
}));
operations.post('/services', wrap(async (req, res) => {
  if (!req.owner) return fail(res, 403, 'Owner access required');
  const { name, duration, travel, advancePercent, consultationMode } = req.body;
  if (!text(name, 100, true) || !integer(duration, 15, 720) || !integer(travel, 0, 180) || !integer(advancePercent, 0, 100) ||
      (doctor(req) && (!['home', 'phone', 'video'].includes(consultationMode) || (consultationMode !== 'home' && travel !== 0))))
    return fail(res, 400, 'Enter a valid service name, duration, travel buffer and advance percentage.');
  const service = await MaliService.create({ name: name.trim(), duration, travel, advancePercent, ...(doctor(req) && { consultationMode }) });
  res.status(201).json({ service });
}));
operations.patch('/services/:id', wrap(async (req, res) => {
  if (!req.owner) return fail(res, 403, 'Owner access required');
  if (!id(req.params.id) || typeof req.body.active !== 'boolean') return fail(res, 400, 'Invalid service update');
  const service = await MaliService.findOneAndUpdate({ _id: req.params.id, ...scope(req) }, { active: req.body.active }, { returnDocument: 'after' });
  if (!service) return fail(res, 404, 'Service unavailable');
  res.json({ service });
}));
customer.get('/', list(true));
operations.get('/', list(false));
customer.post('/', upload, wrap(async (req, res) => {
  const { serviceId, location = '', contact, requirements = '', plantHistory = '', followUpFor, preferred } = req.body;
  if (!id(serviceId) || !text(location, 500) || !text(contact, 30, true) ||
      !text(requirements, 1000, doctor(req)) || !text(plantHistory, 1000))
    return fail(res, 400, 'Check the service, address, contact and notes.');
  const service = await MaliService.findOne({ _id: serviceId, active: true, ...scope(req) }).lean();
  if (!service) return fail(res, 404, 'Service unavailable');
  if (!location.trim() && (!service.consultationMode || service.consultationMode === 'home'))
    return fail(res, 400, 'Enter the visit address.');
  if (followUpFor && (!doctor(req) || !id(followUpFor) || !await MaliBooking.exists({
    _id: followUpFor, customer: req.customer._id, status: 'completed', ...scope(req, true),
  }))) return fail(res, 404, 'Previous consultation unavailable.');
  const date = slot(preferred, service.duration, service.travel);
  if (!date) return fail(res, 400, 'Choose a future date and time in India standard time.');
  let image;
  if (req.file) {
    try { image = await normalizePhoto(req.file.buffer); }
    catch { return fail(res, 400, 'Invalid photo'); }
  }
  const booking = await MaliBooking.create({
    customer: req.customer._id, service, location: location.trim() || (service.consultationMode === 'phone' ? 'Phone consultation' : 'Video consultation'),
    contact: contact.trim(), requirements: requirements.trim(),
    ...(doctor(req) && { plantHistory: plantHistory.trim(), followUpFor: followUpFor || undefined }),
    preferred: date.start, photo: image, hasPhoto: Boolean(image),
  });
  res.status(201).json({ booking: view(booking, false) });
}));
customer.get('/:id/photo', load(true), photo);
operations.get('/:id/photo', load(false), photo);

async function availability(date, staff, session, qualified) {
  const active = { isActive: true, ...(qualified && { plantDoctor: true }), ...(staff && { _id: staff }) };
  // Existing nursery tasks have no start or end time, so they reserve the workday.
  const busyTasks = await WorkTask.distinct('assignedTo', {
    day: date.day, ...(staff && { assignedTo: staff }), booking: { $exists: false }, kind: { $ne: 'stock_issue' }, status: { $ne: 'cancelled' },
  }).session(session);
  const busyVisits = await MaliBooking.distinct('assignment.staff', {
    ...conflictingVisits(staff, date.day), 'assignment.from': { $lt: date.until }, 'assignment.until': { $gt: date.from },
    ...(!staff && { 'assignment.staff': { $exists: true } }),
  }).session(session);
  return Staff.find({ $and: [active, { _id: { $nin: [...busyTasks, ...busyVisits] } }] })
    .select('name').sort({ name: 1 }).limit(100).session(session).lean();
}

operations.get('/:id/availability', load(false), wrap(async (req, res) => {
  const { duration, travel } = req.booking.service;
  const date = slot(req.query.start, duration, travel);
  if (!date) return fail(res, 400, 'Choose a future time in India standard time.');
  res.json({ staff: await availability(date, null, null, doctor(req)) });
}));
operations.post('/:id/quote', load(false), wrap(async (req, res) => {
  const { start, notes = '' } = req.body;
  let total = req.body.total;
  let lineItems;
  if (doctor(req)) {
    const { consultation, treatment = 0, materials = 0 } = req.body;
    if (![consultation, treatment, materials].every(value => isRupeeAmount(value) && value <= 10000000) || !consultation)
      return fail(res, 400, 'Enter the consultation, treatment and materials charges.');
    lineItems = { consultation: Math.round(consultation * 100), treatment: Math.round(treatment * 100), materials: Math.round(materials * 100) };
    total = (lineItems.consultation + lineItems.treatment + lineItems.materials) / 100;
  }
  const { duration, travel, advancePercent } = req.booking.service;
  const date = slot(start, duration, travel);
  if (!date || !isRupeeAmount(total) || total <= 0 || total > 10000000 || !text(notes, 1000))
    return fail(res, 400, 'Check the future visit time, quote amount and notes.');
  if (!(await availability(date, null, null, doctor(req))).length) return fail(res, 409, doctor(req) ? 'No qualified expert is available for this time.' : 'No Mali is available for this time.');
  const paise = Math.round(total * 100);
  if (req.booking.payments.length && paise !== req.booking.quote.total)
    return fail(res, 409, 'Keep the accepted price when rescheduling a paid visit.');
  await change(req, res, {
    status: { $in: ['requested', 'quoted', 'accepted'] }, 'quote.revision': req.booking.quote?.revision || null,
    'payments.kind': req.booking.payments.length ? 'advance' : { $ne: 'advance' },
  }, {
    $set: { status: 'quoted', quote: {
      revision: randomUUID(), start: date.start, day: date.day, total: paise,
      advance: Math.ceil(paise * advancePercent / 100), notes: notes.trim(), lineItems,
    } },
  });
}));
customer.post('/:id/accept', load(true), wrap(async (req, res) => {
  if (!req.booking.quote?.start || +req.booking.quote.start <= Date.now()) return fail(res, 409, 'This quote is unavailable or expired.');
  if (req.body.revision !== req.booking.quote.revision) return fail(res, 409, 'The quote changed. Reload and review it.');
  await change(req, res, { status: 'quoted', 'quote.revision': req.body.revision }, { $set: { status: 'accepted' } });
}));
customer.post('/:id/cancel', load(true), wrap(async (req, res) => {
  await change(req, res, { status: { $in: ['requested', 'quoted', 'accepted'] }, 'payments.0': { $exists: false } }, { $set: { status: 'cancelled' } });
}));
operations.post('/:id/payment', load(false), wrap(async (req, res) => {
  const { kind, reference, method = 'offline_unspecified' } = req.body;
  if (!['cash', 'offline_upi', 'offline_unspecified'].includes(method)) return fail(res, 400, 'Invalid offline payment method.');
  const { quote, payments } = req.booking;
  if (!['advance', 'balance'].includes(kind) || !text(reference, 120, true)) return fail(res, 400, 'Provide a payment reference.');
  if (payments.some(payment => payment.refundedAt)) return fail(res, 409, 'A refund needs reconciliation.');
  const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const amount = kind === 'advance' ? quote?.advance : quote?.total - paid;
  if (!(amount > 0)) return fail(res, 409, 'No payment is due for this step.');
  if (kind === 'advance' && +quote.start <= Date.now()) return fail(res, 409, 'The quoted visit time has passed.');
  const recordedBy = (req.owner || req.manager)._id;
  await change(req, res, {
    status: kind === 'advance' ? 'accepted' : 'completed', 'payments.kind': { $ne: kind }, 'quote.revision': quote.revision,
  }, { $push: { payments: { kind, method, amount, reference: reference.trim(), recordedBy, recordedAt: new Date() } } });
}));
operations.post('/:id/assign', load(false), wrap(async (req, res) => {
  const staff = req.body.staffId;
  if (!id(staff)) return fail(res, 400, doctor(req) ? 'Select a qualified expert.' : 'Select a Mali.');
  const { quote, service, payments } = req.booking;
  if (req.booking.status !== 'accepted' || +quote.start <= Date.now()) return fail(res, 409, 'An accepted future quote is required.');
  if (quote.advance && !payments.some(payment => payment.kind === 'advance' && !payment.refundedAt)) return fail(res, 409, 'Record the advance first.');
  const date = { day: quote.day, from: new Date(+quote.start - service.travel * minutes), until: new Date(+quote.start + (service.duration + service.travel) * minutes) };
  const booking = await withStaffDay(staff, date.day, async session => {
    if (!(await availability(date, staff, session, doctor(req))).length) return null;
    const actorRole = req.owner ? 'owner' : 'manager';
    const clock = quote.start.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    const taskId = new mongoose.Types.ObjectId();
    const record = await MaliBooking.findOneAndUpdate({
      _id: req.booking._id, status: 'accepted', 'quote.revision': quote.revision,
    }, { $set: { status: 'scheduled', assignment: { staff, task: taskId, from: date.from, until: date.until } } }, { session, returnDocument: 'after' }).lean();
    if (!record) return null;
    const details = ('Appointment at ' + clock + ' IST\n' + record.location + '\nContact ' + record.contact + (doctor(req) ? '' : '\n' + record.requirements)).slice(0, 1000);
    await WorkTask.create([{
      _id: taskId, booking: record._id, consultation: doctor(req), title: service.name, details, kind: 'garden_visit', day: date.day, assignedTo: staff,
      history: [{ actor: req[actorRole]._id, actorRole, status: 'assigned', time: new Date() }],
    }], { session });
    return record;
  });
  if (!booking) return fail(res, 409, 'Booking or availability changed. Reload and try again.');
  res.json({ booking: view(booking, true) });
}));
operations.post('/:id/complete', load(false), wrap(async (req, res) => {
  if (doctor(req) && !req.booking.verifiedCare?.verifiedAt)
    return fail(res, 409, 'The assigned expert must verify the diagnosis and treatment first.');
  if (req.booking.status !== 'scheduled' || !await WorkTask.exists({ _id: req.booking.assignment.task, booking: req.booking._id, status: 'completed' }))
    return fail(res, 409, 'The assigned Mali must complete the work first.');
  await change(req, res, { status: 'scheduled' }, {
    $set: { status: 'completed', invoice: { number: 'MALI-' + req.booking._id, issuedAt: new Date() } },
  });
}));
customer.post('/:id/feedback', load(true), wrap(async (req, res) => {
  const { rating, comment = '' } = req.body;
  if (!integer(rating, 1, 5) || !text(comment, 1000)) return fail(res, 400, 'Select a rating from 1 to 5.');
  await change(req, res, { status: 'completed', 'feedback.rating': { $exists: false } }, {
    $set: { feedback: { rating, comment: comment.trim() } },
  });
}));

clinicians.use(wrap(async (req, res, next) => {
  if (req.staff.plantDoctor !== true) return fail(res, 403, 'Owner-approved expert access is required.');
  next();
}));
clinicians.get('/', wrap(async (req, res) => {
  const bookings = await MaliBooking.find({
    'assignment.staff': req.staff._id, ...scope(req, true), status: { $in: ['scheduled', 'completed'] },
  }).sort({ 'quote.start': -1 }).limit(50).lean();
  res.json({ bookings: bookings.map(booking => view(booking, false)) });
}));
clinicians.use('/:id', wrap(async (req, res, next) => {
  if (!id(req.params.id)) return fail(res, 404, 'Consultation unavailable');
  req.booking = await MaliBooking.findOne({
    _id: req.params.id, 'assignment.staff': req.staff._id, ...scope(req, true),
    status: { $in: ['scheduled', 'completed'] },
  }).select(req.path === '/photo' ? '+photo' : '').lean();
  if (!req.booking) return fail(res, 404, 'Consultation unavailable');
  next();
}));
clinicians.get('/:id/photo', photo);
clinicians.post('/:id/verify', wrap(async (req, res) => {
  const { diagnosis, treatment } = req.body;
  if (!text(diagnosis, 1000, true) || !text(treatment, 2000, true))
    return fail(res, 400, 'Enter your verified diagnosis and care recommendations.');
  if (!await WorkTask.exists({ _id: req.booking.assignment.task, status: 'completed', assignedTo: req.staff._id }))
    return fail(res, 409, 'Complete the consultation task before signing the findings.');
  await change(req, res, { status: 'scheduled', 'verifiedCare.verifiedAt': { $exists: false } }, {
    $set: { verifiedCare: { diagnosis: diagnosis.trim(), treatment: treatment.trim(), verifiedBy: req.staff._id, verifiedAt: new Date() } },
  });
}));

module.exports = { bookingCustomer: customer, bookingOperations: operations, bookingClinicians: clinicians };
