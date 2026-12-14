const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const Staff = require('../models/Staff');
const { WorkTask, taskKinds } = require('../models/WorkTask');
const { MaliBooking } = require('../models/MaliBooking');
const { withStaffDay, conflictingVisits } = require('../utils/staffSchedule');
const { normalizePhoto } = require('../config/cloudinary');

const supervisors = express.Router();
const personal = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 3, fieldSize: 4096 } }).single('photo');
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, message) => res.status(status).json({ success: false, message });

function today() {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
  return date.format(new Date());
}

function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const time = new Date(day + 'T00:00:00Z');
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0, 10) === day;
}

function event(req, status) {
  const actorRole = req.owner ? 'owner' : req.manager ? 'manager' : 'staff';
  return { actor: req[actorRole]._id, actorRole, status, time: new Date() };
}

function publicTask(task) {
  const { _id, title, details, kind, day, assignedTo, status, hasPhoto, completionNote } = task;
  return { _id, title, details, kind, day, assignedTo, status, hasPhoto, completionNote };
}

function evidenceResponse(req, res) {
  if (!req.task.evidence) return fail(res, 404, 'Photo unavailable');
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  res.type('image/webp').send(req.task.evidence);
}

function managerTaskScope(manager) {
  const conditions = [];
  if (manager.permissions?.bookings !== true)
    conditions.push({ $or: [{ booking: { $exists: false } }, { consultation: true }] });
  if (manager.permissions?.plantDoctor !== true) conditions.push({ consultation: { $ne: true } });
  if (manager.permissions?.gardenProjects !== true) conditions.push({ project: { $exists: false } });
  return conditions.length ? { $and: conditions } : {};
}

function evidenceScope(ownOnly) {
  return wrap(async (req, res, next) => {
    const filter = { _id: req.params.id };
    if (ownOnly) filter.assignedTo = req.staff._id;
    if (req.manager) Object.assign(filter, managerTaskScope(req.manager));
    if (!mongoose.isObjectIdOrHexString(filter._id)) return fail(res, 404, 'Task unavailable');
    const task = await WorkTask.findOne(filter).select('+evidence');
    if (!task) return fail(res, 404, 'Task unavailable');
    req.task = task;
    next();
  });
}

async function readPhoto(req) {
  if (!req.file) return undefined;
  try { return await normalizePhoto(req.file.buffer); }
  catch { throw Object.assign(new Error('Invalid photo'), { status: 400 }); }
}

function text(value, max) {
  return typeof value === 'string' && value.trim().length <= max;
}

supervisors.get('/assignees', wrap(async (_req, res) => {
  const staff = await Staff.find({ isActive: true }).select('name').sort({ name: 1 }).limit(100).lean();
  res.json({ success: true, staff });
}));

supervisors.get('/', wrap(async (req, res) => {
  const day = req.query.day || today();
  if (!validDay(day)) return fail(res, 400, 'Use a valid assignment date');
  const tasks = await WorkTask.find({ day, ...(req.manager && managerTaskScope(req.manager)) }).sort({ createdAt: -1 }).limit(200).populate('assignedTo', 'name').lean();
  res.json({ success: true, day, tasks: tasks.map(publicTask) });
}));

supervisors.post('/', wrap(async (req, res) => {
  const { title, details = '', kind, day, assignedTo } = req.body;
  if (!text(title, 120) || !title.trim() || !text(details, 1000) || !taskKinds.includes(kind) ||
      kind === 'stock_issue' || !validDay(day) || typeof assignedTo !== 'string' || !mongoose.isObjectIdOrHexString(assignedTo))
    return fail(res, 400, 'Check the assignment details');
  if (!await Staff.exists({ _id: assignedTo, isActive: true })) return fail(res, 404, 'Staff account unavailable');
  const task = await withStaffDay(assignedTo, day, async session => {
    if (await MaliBooking.exists(conflictingVisits(assignedTo, day)).session(session) ||
        await WorkTask.exists({ assignedTo, day, project: { $exists: true }, status: { $ne: 'cancelled' } }).session(session)) return null;
    const [created] = await WorkTask.create([{ title, details, kind, day, assignedTo, history: [event(req, 'assigned')] }], { session });
    return created;
  });
  if (!task) return fail(res, 409, 'This Mali has a customer visit or project that day.');
  await task.populate('assignedTo', 'name');
  res.status(201).json({ success: true, task: publicTask(task) });
}));

supervisors.get('/:id/photo', evidenceScope(false), evidenceResponse);
supervisors.patch('/:id/status', wrap(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!mongoose.isObjectIdOrHexString(id)) return fail(res, 404, 'Task unavailable');
  if (!['completed', 'cancelled'].includes(status)) return fail(res, 400, 'Invalid status');
  const eligible = status === 'completed' ? ['reported'] : ['assigned', 'started', 'reported'];
  const task = await WorkTask.findOneAndUpdate({ _id: id, booking: { $exists: false }, project: { $exists: false }, status: { $in: eligible } }, {
    $set: { status }, $push: { history: event(req, status) },
  }, { returnDocument: 'after' }).populate('assignedTo', 'name');
  if (!task) return fail(res, 409, 'Task changed. Reload and try again.');
  res.json({ success: true, task: publicTask(task) });
}));

personal.get('/', wrap(async (req, res) => {
  const day = today();
  const tasks = await WorkTask.find({ assignedTo: req.staff._id, $or: [
    { day }, { day: { $lt: day }, status: { $in: ['assigned', 'started'] } },
  ] }).sort({ day: 1, createdAt: -1 }).limit(100).lean();
  res.json({ success: true, day, tasks: tasks.map(publicTask) });
}));

personal.post('/stock-issues', upload, wrap(async (req, res) => {
  const { title, details = '' } = req.body;
  if (!text(title, 120) || !title.trim() || !text(details, 1000)) return fail(res, 400, 'Enter the damage or plant loss details');
  const evidence = await readPhoto(req);
  const task = await WorkTask.create({
    title, details, kind: 'stock_issue', day: today(), assignedTo: req.staff._id, status: 'reported',
    evidence, hasPhoto: Boolean(evidence), history: [event(req, 'reported')],
  });
  res.status(201).json({ success: true, task: publicTask(task) });
}));

personal.get('/:id/photo', evidenceScope(true), evidenceResponse);
personal.patch('/:id/status', upload, wrap(async (req, res) => {
  const { id } = req.params;
  const { status, completionNote = '' } = req.body;
  if (!mongoose.isObjectIdOrHexString(id)) return fail(res, 404, 'Task unavailable');
  const selector = { _id: id, assignedTo: req.staff._id };
  if (!await WorkTask.exists(selector)) return fail(res, 404, 'Task unavailable');
  if (!['started', 'completed'].includes(status) || !text(completionNote, 1000) ||
      (status === 'started' && (req.file || completionNote))) return fail(res, 400, 'Invalid task update');
  const evidence = await readPhoto(req);
  const previous = status === 'started' ? 'assigned' : 'started';
  const changes = { status, completionNote, ...(evidence && { evidence, hasPhoto: true }) };
  const task = await WorkTask.findOneAndUpdate({ ...selector, status: previous }, {
    $set: changes, $push: { history: event(req, status) },
  }, { returnDocument: 'after' });
  if (!task) return fail(res, 409, 'Task changed. Reload and try again.');
  res.json({ success: true, task: publicTask(task) });
}));

module.exports = { supervisorTasks: supervisors, personalTasks: personal };
