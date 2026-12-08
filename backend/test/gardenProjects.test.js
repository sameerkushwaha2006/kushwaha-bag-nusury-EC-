const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');

test('garden development scopes photos, payments, labour scheduling and project margins', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const database = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + database + '?replicaSet=nurseryTest');
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const Customer = require('../models/Customer');
  const Manager = require('../models/Manager');
  const Owner = require('../models/Owner');
  const Staff = require('../models/Staff');
  const { WorkTask } = require('../models/WorkTask');
  const password = 'only-for-tests';
  const [owner, manager, limited, staff, customer, stranger] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Manager.create({ name: 'Manager', email: 'projects@example.invalid', permissions: { gardenProjects: true }, password }),
    Manager.create({ name: 'Limited', email: 'limited@example.invalid', permissions: { tasks: true }, password }),
    Staff.create({ name: 'Mali', email: 'mali@example.invalid', password }),
    Customer.create({ name: 'Customer', phone: '1111111111', password }),
    Customer.create({ name: 'Stranger', phone: '2222222222', password }),
  ]);
  const token = user => jwt.sign({ id: user.id, role: user === owner ? 'owner' : user.role, version: 0 }, process.env.JWT_SECRET);
  async function api(path, user, body) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: 'Bearer ' + token(user), ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    const json = response.headers.get('content-type')?.includes('application/json');
    return {
      status: response.status,
      data: json ? await response.json() : Buffer.from(await response.arrayBuffer()),
      cache: response.headers.get('cache-control'),
    };
  }

  const customerProjects = '/customer/garden-projects';
  const projects = '/manager/garden-projects';
  const day = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const form = new FormData();
  const input = { gardenType: 'Patio', location: '10 Test Lane', contact: '1111111111', space: '8 × 6 m',
    requirements: 'Shaded seating and planter beds', plants: 'Aloe', budget: '25000.50', targetDate: day };
  for (const [key, value] of Object.entries(input)) form.append(key, value);
  const photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'green' } }).png().toBuffer();
  form.append('photos', new Blob([photo]), 'patio.png');
  const created = await api(customerProjects, customer, form);
  assert.equal(created.status, 201);
  const projectId = created.data.project._id;
  const operations = projects + '/' + projectId;
  const mine = customerProjects + '/' + projectId;
  const post = (action, body = {}) => api(operations + '/' + action, manager, body);
  assert.equal((await api(projects, limited)).status, 403);
  assert.equal((await api(mine + '/photos/0', stranger)).status, 404);
  const site = await api(mine + '/photos/0', customer);
  assert.equal(site.status, 200);
  assert.match(site.cache, /no-store/);
  assert.equal((await sharp(site.data).metadata()).format, 'webp');
  assert.equal((await post('consultation', { day, time: '10:00', fee: 100 })).status, 200);
  assert.equal((await post('review', { notes: 'Soil and access inspected.' })).status, 409);
  assert.equal((await post('payments', { kind: 'consultation', reference: 'consultation fixture' })).status, 200);
  assert.equal((await post('review', { notes: 'Soil and access inspected.' })).status, 200);
  const sent = await post('quote', { scope: 'Planters and seating', materials: 300, labour: 400, transport: 75.54, advance: 200 });
  assert.equal(sent.status, 200);
  const quote = sent.data.project.quote;
  assert.equal(quote.total, 77554);
  assert.equal((await api(mine + '/approve', customer, { version: 'stale' })).status, 409);
  assert.equal((await api(mine + '/approve', stranger, { version: quote.version })).status, 404);
  assert.equal((await api(mine + '/approve', customer, { version: quote.version })).status, 200);
  const work = { day, staffId: staff.id, title: 'Plant beds', materials: 'Six pots and compost' };
  assert.equal((await post('work', work)).status, 409);
  const advance = { kind: 'advance', reference: 'advance fixture' };
  const deposits = await Promise.all([post('payments', advance), post('payments', advance)]);
  assert.deepEqual(deposits.map(row => row.status).sort(), [200, 409]);
  const maintenance = await api('/owner/tasks', owner, { title: 'Nursery shift', day, kind: 'maintenance', assignedTo: staff.id });
  assert.equal(maintenance.status, 201);
  assert.equal((await post('work', work)).status, 409);
  const workDay = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
  assert.equal((await post('work', { ...work, day: workDay })).status, 200);
  assert.equal((await api('/owner/tasks', owner, { title: 'Nursery shift', day: workDay, kind: 'maintenance', assignedTo: staff.id })).status, 409);
  assert.equal((await api('/manager/tasks?day=' + workDay, limited)).data.tasks.length, 0);
  assert.equal((await post('updates', { message: 'Planters delivered.' })).status, 200);
  const cost = { key: randomUUID(), kind: 'materials', rupees: 240.53, reference: 'receipt fixture' };
  assert.equal((await post('costs', cost)).status, 200);
  assert.equal((await post('costs', cost)).data.project.costs.length, 1);
  assert.equal((await post('complete')).status, 409);
  assert.equal((await post('payments', { kind: 'balance', reference: 'balance fixture' })).status, 200);
  assert.equal((await post('complete')).status, 409);
  const assignment = await WorkTask.findOne({ project: projectId });
  const staffState = 'http://127.0.0.1:' + server.address().port + '/api/staff/tasks/' + assignment.id + '/status';
  for (const status of ['started', 'completed']) {
    const change = await fetch(staffState, { method: 'PATCH',
      headers: { Authorization: 'Bearer ' + token(staff), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }) });
    assert.equal(change.status, 200);
  }
  const done = await post('complete');
  assert.equal(done.status, 200);
  assert.equal(done.data.project.cashMargin, 63501);
  const list = await api(customerProjects, customer);
  assert.equal(list.data.projects[0].invoice.number, 'GARDEN-' + projectId);
  assert.equal(list.data.projects[0].costs, undefined);
  assert.equal(list.data.projects[0].work[0].materials, undefined);
});
