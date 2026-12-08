const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');

test('Mali bookings enforce quote, payment, assignment, privacy and completion across roles', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const Owner = require('../models/Owner');
  const Manager = require('../models/Manager');
  const Staff = require('../models/Staff');
  const Customer = require('../models/Customer');
  const { MaliBooking, StaffDay } = require('../models/MaliBooking');
  await Promise.all([MaliBooking.init(), StaffDay.init()]);
  const password = 'only-for-tests';
  const [owner, manager, limited, staff, customer, other] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Manager.create({ name: 'Manager', email: 'ops@example.invalid', permissions: { bookings: true, plantDoctor: true }, password }),
    Manager.create({ name: 'Limited', email: 'limited@example.invalid', permissions: { tasks: true }, password }),
    Staff.create({ name: 'Mali', email: 'mali@example.invalid', password }),
    Customer.create({ name: 'Customer', phone: '1111111111', password }),
    Customer.create({ name: 'Other', phone: '2222222222', password }),
  ]);
  const token = (account, role = account.role) => jwt.sign({ id: account.id, role, version: 0 }, process.env.JWT_SECRET);
  const request = async (path, auth, method = 'GET', body) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method,
      headers: { Authorization: 'Bearer ' + auth, ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    if (response.headers.get('content-type')?.includes('application/json'))
      return { status: response.status, data: await response.json() };
    return { status: response.status, headers: response.headers, bytes: await response.arrayBuffer() };
  };
  const ownerToken = token(owner, 'owner');
  const managerToken = token(manager);
  const customerToken = token(customer);
  const mine = '/customer/bookings';
  const ops = '/manager/bookings';
  const control = '/owner/bookings';
  const day = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const start = day + 'T10:00';
  const input = { name: 'Garden maintenance', duration: 60, travel: 30, advancePercent: 25 };
  assert.equal((await request(ops, token(limited))).status, 403);
  assert.equal((await request(ops + '/services', managerToken, 'POST', input)).status, 403);
  const newService = await request(control + '/services', ownerToken, 'POST', input);
  assert.equal(newService.status, 201);
  const serviceId = newService.data.service._id;

  const photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'green' } }).png().toBuffer();
  const form = new FormData();
  const visit = { serviceId, location: '10 Test Lane', contact: '1111111111', preferred: start };
  for (const [key, value] of Object.entries(visit)) form.append(key, value);
  form.append('photo', new Blob([photo]), 'garden.png');
  const requestOne = await request(mine, customerToken, 'POST', form);
  const requestTwo = await request(mine, customerToken, 'POST', visit);
  assert.equal(requestOne.status, 201);
  assert.equal(requestTwo.status, 201);
  const first = '/' + requestOne.data.booking._id;
  const second = '/' + requestTwo.data.booking._id;
  assert.equal(requestOne.data.booking.photo, undefined);
  assert.equal((await request(mine + first + '/photo', token(other))).status, 404);
  const image = await request(mine + first + '/photo', customerToken);
  assert.equal(image.status, 200);
  assert.match(image.headers.get('cache-control'), /no-store/);
  assert.equal((await sharp(Buffer.from(image.bytes)).metadata()).format, 'webp');

  const taskInput = { title: 'Nursery maintenance', kind: 'maintenance', day, assignedTo: staff.id };
  const nursery = await request('/owner/tasks', ownerToken, 'POST', taskInput);
  assert.equal(nursery.status, 201);
  assert.equal((await request(ops + first + '/quote', managerToken, 'POST', { start, total: 500 })).status, 409);
  assert.equal((await request('/owner/tasks/' + nursery.data.task._id + '/status', ownerToken, 'PATCH', { status: 'cancelled' })).status, 200);

  for (const [path, time] of [[first, start], [second, day + 'T11:30']]) {
    const sent = await request(ops + path + '/quote', managerToken, 'POST', { start: time, total: 500 });
    assert.equal(sent.status, 200, JSON.stringify(sent));
    assert.equal(sent.data.booking.quote.advance, 12500);
    const accept = revision => request(mine + path + '/accept', customerToken, 'POST', { revision });
    assert.equal((await accept('old quote')).status, 409);
    assert.equal((await accept(sent.data.booking.quote.revision)).status, 200);
    assert.equal((await request(ops + path + '/assign', managerToken, 'POST', { staffId: staff.id })).status, 409);
    const deposit = { kind: 'advance', reference: 'fixture deposit' };
    assert.equal((await request(ops + path + '/payment', managerToken, 'POST', deposit)).status, 200);
    assert.equal((await request(ops + path + '/payment', managerToken, 'POST', deposit)).status, 409);
  }
  // The visit times do not overlap. Their travel buffers do.
  const results = await Promise.all([first, second].map(path => request(ops + path + '/assign', managerToken, 'POST', { staffId: staff.id })));
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  const booked = results.find(result => result.status === 200).data.booking;
  const booking = '/' + booked._id;
  const task = '/' + booked.assignment.task;
  assert.equal((await request('/owner/tasks', ownerToken, 'POST', taskInput)).status, 409);
  assert.equal((await request('/manager/tasks?day=' + day, token(limited))).data.tasks.length, 1);
  assert.equal((await request(ops + booking + '/complete', managerToken, 'POST')).status, 409);
  assert.equal((await request('/staff/tasks' + task + '/status', token(staff), 'PATCH', { status: 'started' })).status, 200);
  assert.equal((await request('/staff/tasks' + task + '/status', token(staff), 'PATCH', { status: 'completed' })).status, 200);
  const complete = await request(ops + booking + '/complete', managerToken, 'POST');
  assert.equal(complete.status, 200);
  assert.equal(complete.data.booking.invoice.number, 'MALI-' + booked._id);
  assert.equal((await request(ops + booking + '/payment', managerToken, 'POST', { kind: 'balance', reference: 'fixture balance' })).status, 200);
  assert.equal((await request(mine + booking + '/feedback', customerToken, 'POST', { rating: 5 })).status, 200);
  assert.equal((await request(mine + booking + '/feedback', customerToken, 'POST', { rating: 3 })).status, 409);
  const history = (await request(mine, customerToken)).data.bookings.find(record => record._id === booked._id);
  assert.equal(history.assignment, undefined);
  assert.equal(history.payments.reduce((sum, payment) => sum + payment.amount, 0), 50000);
  assert.equal(history.feedback.rating, 5);
  const doctorCustomer = '/customer/consultations';
  const doctorOwner = '/owner/consultations';
  const doctorOps = '/manager/consultations';
  const clinic = '/staff/consultations';
  const employee = token(staff);
  const symptoms = await request(doctorCustomer + '/preliminary?symptom=wilting', customerToken);
  assert.match(symptoms.data.guidance.uncertainty, /uncertain/);
  assert.equal((await request(doctorCustomer + '/preliminary?symptom=toString', customerToken)).status, 400);
  assert.equal((await request(doctorOps, token(limited))).status, 403);
  assert.equal((await request(clinic, employee)).status, 403);
  assert.equal((await request(doctorOps + '/experts/' + staff.id, managerToken, 'PATCH', { qualified: true })).status, 403);
  assert.equal((await request(doctorOwner + '/experts/' + staff.id, ownerToken, 'PATCH', { qualified: true })).status, 200);
  const doctorService = await request(doctorOwner + '/services', ownerToken, 'POST', {
    name: 'Plant consultation', consultationMode: 'phone', duration: 30, advancePercent: 100, travel: 0,
  });
  assert.equal(doctorService.status, 201);
  const doctorId = doctorService.data.service._id;
  assert.equal((await request(mine + '/services', customerToken)).data.services.some(item => item._id === doctorId), false);
  const visitForm = new FormData();
  const consultStart = day + 'T13:00';
  const consultation = { serviceId: doctorId, contact: visit.contact, preferred: consultStart, requirements: 'Wilting', plantHistory: 'Repotted recently.' };
  assert.equal((await request(mine, customerToken, 'POST', consultation)).status, 404);
  for (const [key, value] of Object.entries(consultation)) visitForm.append(key, value);
  visitForm.append('photo', new Blob([photo]), 'plant.png');
  const asked = await request(doctorCustomer, customerToken, 'POST', visitForm);
  assert.equal(asked.status, 201);
  const casePath = '/' + asked.data.booking._id;
  assert.equal((await request(ops + casePath + '/photo', managerToken)).status, 404);
  const careQuote = await request(doctorOps + casePath + '/quote', managerToken, 'POST', {
    start: consultStart, consultation: 110, treatment: 23.12, materials: 38.42,
  });
  assert.equal(careQuote.status, 200, JSON.stringify(careQuote));
  assert.equal(careQuote.data.booking.quote.total, 17154);
  assert.equal((await request(doctorCustomer + casePath + '/accept', customerToken, 'POST', { revision: careQuote.data.booking.quote.revision })).status, 200);
  assert.equal((await request(doctorOps + casePath + '/payment', managerToken, 'POST', { kind: 'advance', reference: 'fixture' })).status, 200);
  const assigned = await request(doctorOps + casePath + '/assign', managerToken, 'POST', { staffId: staff.id });
  assert.equal(assigned.status, 200);
  assert.equal((await request(clinic + casePath + '/photo', employee)).status, 200);
  const care = { diagnosis: 'Roots checked during consultation.', treatment: 'Monitor drainage.' };
  assert.equal((await request(clinic + casePath + '/verify', employee, 'POST', care)).status, 409);
  const careTask = '/staff/tasks/' + assigned.data.booking.assignment.task + '/status';
  assert.equal((await request(careTask, employee, 'PATCH', { status: 'started' })).status, 200);
  assert.equal((await request(careTask, employee, 'PATCH', { status: 'completed' })).status, 200);
  assert.equal((await request(doctorOps + casePath + '/complete', managerToken, 'POST')).status, 409);
  assert.equal((await request(clinic + casePath + '/verify', employee, 'POST', care)).status, 200);
  const finished = await request(doctorOps + casePath + '/complete', managerToken, 'POST');
  assert.equal(finished.status, 200);
  assert.equal(finished.data.booking.verifiedCare.treatment, care.treatment);
  assert.equal(finished.data.booking.verifiedCare.verifiedBy, undefined);
  const followUp = { ...consultation, followUpFor: asked.data.booking._id };
  assert.equal((await request(doctorCustomer, token(other), 'POST', followUp)).status, 404);
  assert.equal((await request(doctorCustomer, customerToken, 'POST', followUp)).status, 201);
  assert.equal((await request(doctorOwner + '/experts/' + staff.id, ownerToken, 'PATCH', { qualified: false })).status, 200);
  assert.equal((await request(clinic + casePath + '/photo', employee)).status, 403);

});
