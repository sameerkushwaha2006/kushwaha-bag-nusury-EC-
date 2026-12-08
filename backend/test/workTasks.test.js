const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');

test('employee work is assigned, scoped and completed with private evidence', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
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

  const password = 'only-for-tests';
  const Owner = require('../models/Owner');
  const Manager = require('../models/Manager');
  const Staff = require('../models/Staff');
  const [owner, manager, staff, other] = await Promise.all([
    Owner.create({ name: 'Owner', email: 'owner@example.invalid', password }),
    Manager.create({ name: 'Manager', email: 'manager@example.invalid', password, permissions: { tasks: false } }),
    Staff.create({ name: 'Mali', email: 'mali@example.invalid', password }),
    Staff.create({ name: 'Other', email: 'other@example.invalid', password }),
  ]);
  const token = (role, account) => jwt.sign({ id: account.id, role, version: 0 }, process.env.JWT_SECRET);
  const ownerToken = token('owner', owner);
  const staffToken = token('staff', staff);
  const otherToken = token('staff', other);
  const managerToken = token('manager', manager);
  const request = (path, auth, method = 'GET', body) => fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method,
    headers: { Authorization: 'Bearer ' + auth, ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const input = { title: 'Water patio plants', day, kind: 'watering', assignedTo: staff.id };
  assert.equal((await request('/manager/tasks', managerToken, 'POST', input)).status, 403);
  assert.equal((await request('/owner/tasks', ownerToken, 'POST', { ...input, day: '2026-02-30' })).status, 400);
  const response = await request('/owner/tasks', ownerToken, 'POST', input);
  assert.equal(response.status, 201);
  const { task } = await response.json();
  assert.equal((await (await request('/staff/tasks', staffToken)).json()).tasks.length, 1);
  assert.equal((await (await request('/staff/tasks', otherToken)).json()).tasks.length, 0);
  const path = '/staff/tasks/' + task._id;
  assert.equal((await request(path + '/status', otherToken, 'PATCH', { status: 'started' })).status, 404);
  assert.equal((await request(path + '/status', staffToken, 'PATCH', { status: 'completed' })).status, 409);
  assert.equal((await request(path + '/status', staffToken, 'PATCH', { status: 'started' })).status, 200);
  const photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'green' } }).png().toBuffer();
  const form = new FormData();
  form.append('status', 'completed');
  form.append('completionNote', 'Finished.');
  form.append('photo', new Blob([photo]), 'fixture.png');
  const complete = await request(path + '/status', staffToken, 'PATCH', form);
  assert.equal(complete.status, 200);
  assert.equal((await complete.json()).task.hasPhoto, true);
  assert.equal((await request(path + '/photo', otherToken)).status, 404);
  const image = await request(path + '/photo', staffToken);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('content-type'), 'image/webp');
  assert.match(image.headers.get('cache-control'), /no-store/);
  assert.equal((await request('/owner/tasks/' + task._id + '/photo', ownerToken)).status, 200);
  const report = await request('/staff/tasks/stock-issues', staffToken, 'POST', { title: 'Damaged tray' });
  assert.equal(report.status, 201);
  const { task: issue } = await report.json();
  const resolved = await request('/owner/tasks/' + issue._id + '/status', ownerToken, 'PATCH', { status: 'completed' });
  assert.equal(resolved.status, 200);
  const { WorkTask } = require('../models/WorkTask');
  assert.deepEqual((await WorkTask.findById(task._id)).history.map(item => item.status), ['assigned', 'started', 'completed']);
});
