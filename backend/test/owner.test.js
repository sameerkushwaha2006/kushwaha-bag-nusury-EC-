const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { ownerOtpStep } = require('../utils/ownerOtp');

const seed = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
process.env.OWNER_TOTP_SECRET = seed;
process.env.JWT_SECRET = randomUUID();

function authenticatorCode(now) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const digest = createHmac('sha1', '12345678901234567890').update(counter).digest();
  return String((digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}

test('Owner authenticator matches the RFC 6238 SHA-1 vector truncated to six digits', () => {
  assert.equal(ownerOtpStep('287082', 59000), 1);
  assert.equal(ownerOtpStep('287082', 600000), null);
});

test('Owner provisions and revokes employee access through one-time invitations', { skip: process.env.NURSERY_TEST_DB !== '1' }, async t => {
  const db = 'nursery_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:27171/' + db + '?replicaSet=nurseryTest');
  const Owner = require('../models/Owner');
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const password = 'nursery-fixture-password';
  const { email } = await Owner.create({ name: 'Fixture Owner', email: 'owner@example.invalid', password });
  const request = (path, method = 'GET', body, token) => fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body),
  });
  const code = authenticatorCode(Date.now());
  const signIn = { email, password, code };
  assert.equal((await request('/owner/employees')).status, 401);
  assert.equal((await request('/owner/login', 'POST', { ...signIn, code: 'bad' })).status, 401);
  const login = await request('/owner/login', 'POST', signIn);
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const staffIdentity = { email: 'staff@example.invalid', name: 'Fixture Staff', role: 'staff' };
  const managerRole = jwt.sign({ id: new mongoose.Types.ObjectId(), role: 'manager' }, process.env.JWT_SECRET);
  assert.equal((await request('/owner/login', 'POST', signIn)).status, 401);
  assert.equal((await request('/owner/employees', 'POST', staffIdentity, managerRole)).status, 403);

  const invite = await request('/owner/employees', 'POST', staffIdentity, token);
  assert.equal(invite.status, 201);
  const { token: activationToken, employee } = await invite.json();
  assert.equal(employee.permissions.manageOrders, false);
  const staffLogin = () => request('/staff/auth/login', 'POST', { email: employee.email, password });
  assert.equal((await staffLogin()).status, 401);
  const activate = value => request('/employees/activate', 'POST', { password, token: value });
  const activations = await Promise.all([activate(activationToken), activate(activationToken)]);
  assert.deepEqual(activations.map(response => response.status).sort(), [200, 400]);
  const staffSession = await (await staffLogin()).json();
  assert.ok(staffSession.token);
  const employeeRoute = '/owner/employees/staff/' + employee._id;
  assert.equal((await request(employeeRoute, 'PATCH', { permissions: { manageOrders: true } }, token)).status, 200);
  assert.equal((await request('/staff/auth/me', 'GET', undefined, staffSession.token)).status, 401);
  const list = await (await request('/owner/employees', 'GET', undefined, token)).json();
  assert.equal(list.employees[0].permissions.manageOrders, true);
  assert.equal('activationDigest' in list.employees[0], false);
  const reset = await request(employeeRoute + '/invitation', 'POST', {}, token);
  assert.equal(reset.status, 200);
  assert.equal((await staffLogin()).status, 401);
  assert.equal((await activate((await reset.json()).token)).status, 200);
  assert.equal((await staffLogin()).status, 200);
  const managerInvite = await request('/owner/employees', 'POST', { role: 'manager', name: 'Fixture Manager', email: 'manager@example.invalid' }, token);
  assert.equal(managerInvite.status, 201);
  const manager = await managerInvite.json();
  assert.equal((await activate(manager.token)).status, 200);
  const loginManager = async () => (await (await request('/manager/login', 'POST', { email: manager.employee.email, password })).json()).token;
  const firstManagerToken = await loginManager();
  assert.equal((await request('/manager/dashboard', 'GET', undefined, firstManagerToken)).status, 403);
  assert.equal((await request('/manager/staff', 'POST', staffIdentity, firstManagerToken)).status, 403);
  const flags = { reports: true, orders: false, customers: false, inventory: false, notifications: false, catalogue: true, pricing: false, tasks: false, archiveProducts: false, pos: false, posReturns: false, coupons: false, bookings: false, plantDoctor: false, gardenProjects: false, accounting: false, support: false };
  assert.equal((await request('/owner/employees/manager/' + manager.employee._id, 'PATCH', { permissions: flags }, token)).status, 200);
  assert.equal((await request('/manager/dashboard', 'GET', undefined, firstManagerToken)).status, 401);
  const allowedManager = await loginManager();
  assert.equal((await request('/manager/dashboard', 'GET', undefined, allowedManager)).status, 200);
  assert.equal((await request('/orders/manager/all', 'GET', undefined, allowedManager)).status, 403);
  const category = { name: 'Planters', slug: 'planters' };
  assert.equal((await request('/categories', 'POST', category, allowedManager)).status, 403);
  assert.equal((await request('/manager/categories', 'POST', category, firstManagerToken)).status, 401);
  assert.equal((await request('/manager/categories', 'POST', category, allowedManager)).status, 201);
  const child = { name: 'Clay planters', slug: 'clay-planters', parent: 'planters' };
  assert.equal((await request('/categories', 'POST', child, token)).status, 201);
  assert.equal((await request('/categories', 'POST', { name: 'Nested', slug: 'nested', parent: 'clay-planters' }, token)).status, 400);
  const Product = require('../models/Product');
  await Product.init();
  const fixture = { name: 'Fixture planter', category: child.slug, price: 100, purchaseCost: 40, stock: 2, sku: 'qa-pot' };
  const created = await request('/owner/catalogue', 'POST', fixture, token);
  assert.equal(created.status, 201);
  const { product } = await created.json();
  assert.equal(product.sku, 'QA-POT');
  assert.equal((await (await request('/owner/catalogue/' + product._id, 'GET', undefined, token)).json()).product.purchaseCost, 40);
  assert.equal('purchaseCost' in (await (await request('/products/' + product._id)).json()).product, false);
  assert.equal('purchaseCost' in (await (await request('/manager/catalogue/' + product._id, 'GET', undefined, allowedManager)).json()).product, false);
  assert.equal((await request('/owner/catalogue', 'POST', fixture, token)).status, 409);
  assert.equal((await request('/manager/catalogue/' + product._id, 'PUT', { price: 70 }, allowedManager)).status, 403);
  assert.equal((await request('/manager/catalogue/' + product._id, 'PUT', { stock: 7 }, allowedManager)).status, 403);
  assert.equal((await request('/manager/catalogue/' + product._id, 'PUT', { description: 'Edited' }, allowedManager)).status, 200);
  const importPath = '/owner/catalogue/import';
  const csv = 'sku,name,category,price\nqa-draft,"Imported, draft",planters,15.20';
  assert.equal((await request('/manager/catalogue/import', 'POST', { csv }, allowedManager)).status, 403);
  assert.equal((await request(importPath, 'POST', { csv: csv + '\nqa-pot,Duplicate,planters,22' }, token)).status, 409);
  assert.equal(await Product.exists({ sku: 'QA-DRAFT' }), null);
  const imported = await request(importPath, 'POST', { csv }, token);
  assert.equal(imported.status, 201);
  const draft = await Product.findOne({ sku: 'QA-DRAFT' });
  assert.equal(draft.isActive, false);
  assert.equal(draft.name, 'Imported, draft');
  assert.equal((await request('/products/' + draft.id)).status, 404);
  const variation = { ...fixture, sku: 'QA-POT-LARGE', variantOf: product._id, variantLabel: 'Large', stock: 3, stockUnit: 'pot' };
  const variantReply = await request('/owner/catalogue', 'POST', variation, token);
  assert.equal(variantReply.status, 201);
  const { product: variant } = await variantReply.json();
  assert.equal((await request('/owner/catalogue', 'POST', { ...variation, variantOf: variant._id, sku: 'QA-NESTED' }, token)).status, 400);
  const group = await (await request('/products/' + variant._id)).json();
  assert.deepEqual(new Set(group.variants.map(item => item._id)), new Set([product._id, variant._id]));
  assert.equal(group.variants.some(item => 'purchaseCost' in item), false);
  const customer = await require('../models/Customer').create({ name: 'Fixture buyer', phone: '0000000000', password });
  const { order } = await require('../services/checkout').checkout(customer, {
    items: [{ product: variant._id, quantity: 1 }], phone: customer.phone,
    deliveryAddress: { street: 'Test lane', city: 'Ghazipur', pincode: '233001' },
  }, 'variant-checkout');
  assert.equal((await request('/manager/orders/' + order._id + '/status', 'PUT', { status: 'confirmed' }, allowedManager)).status, 403);
  assert.equal((await request('/owner/orders/' + order._id + '/status', 'PUT', { status: 'confirmed' }, token)).status, 200);
  assert.equal(order.items[0].stockUnit, 'pot');
  assert.equal(order.items[0].variantLabel, 'Large');
  assert.equal((await Product.findById(variant._id)).stock, 2);
  assert.equal((await Product.findById(product._id)).stock, 2);
  assert.equal((await request('/manager/catalogue/' + product._id, 'DELETE', undefined, allowedManager)).status, 403);
  const newCoupon = await request('/owner/coupons', 'POST', { code: 'OWNER-QA', discountValue: 10, discountType: 'percentage' }, token);
  assert.equal(newCoupon.status, 201);
  assert.equal((await request('/owner/coupons', 'GET', undefined, allowedManager)).status, 403);
  const workbook = require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures/catalogue.xlsx'));
  const uploadWorkbook = async bytes => {
    const form = new FormData();
    form.append('file', new Blob([bytes]), 'catalogue.xlsx');
    return fetch(`http://127.0.0.1:${server.address().port}/api/owner/catalogue/import`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form,
    });
  };
  assert.equal((await uploadWorkbook(Buffer.from('invalid'))).status, 400);
  assert.equal((await uploadWorkbook(workbook)).status, 201);
  const excelDraft = await Product.findOne({ sku: 'XLS-QA' });
  assert.equal(excelDraft.isActive, false);
  assert.equal(excelDraft.price, 42.5);
  const duplicateResponse = await request('/owner/catalogue/' + variant._id + '/duplicate', 'POST', {}, token);
  assert.equal(duplicateResponse.status, 201);
  const duplicate = (await duplicateResponse.json()).product;
  assert.equal(duplicate.isActive, false);
  assert.equal(duplicate.stock, 0);
  assert.equal(duplicate.sku, undefined);
  assert.equal(duplicate.variantOf, undefined);
  const read = await (await request('/products?category=planters')).json();
  assert.equal(read.products[0].category, child.slug);
  assert.equal((await request('/categories/planters', 'PATCH', { active: false }, token)).status, 200);
  const visible = await (await request('/categories')).json();
  assert.equal(visible.categories.some(({ slug }) => [category.slug, child.slug].includes(slug)), false);
  assert.equal((await (await request('/products?category=planters')).json()).products.length, 0);
  assert.equal((await request('/categories/indoor', 'PATCH', { name: 'Indoor collection' }, token)).status, 200);
  const managerPath = '/owner/employees/manager/' + manager.employee._id;
  const managerCoupons = '/manager/coupons';
  assert.equal((await request(managerCoupons, 'GET', undefined, allowedManager)).status, 403);
  assert.equal((await request(managerPath, 'PATCH', {
    permissions: { ...flags, coupons: true }, couponLimits: { maxPercent: 15, maxAmount: 25 },
  }, token)).status, 200);
  const delegated = await loginManager();
  const draftCoupon = { code: 'MGR-OFFER', discountType: 'percentage', discountValue: 30 };
  assert.equal((await request(managerCoupons, 'POST', draftCoupon, delegated)).status, 403);
  const issued = await request(managerCoupons, 'POST', { ...draftCoupon, discountValue: 10 }, delegated);
  assert.equal(issued.status, 201);
  const { coupon: bounded } = await issued.json();
  assert.equal(bounded.maxDiscount, 25);
  assert.equal((await request(managerCoupons + '/' + bounded._id, 'PUT', { maxDiscount: 40 }, delegated)).status, 403);
  const { coupon: ownerControlled } = await newCoupon.json();
  assert.equal((await request(managerCoupons + '/' + ownerControlled._id, 'PUT', { discountValue: 1 }, delegated)).status, 404);
  const buyerToken = jwt.sign({ id: customer.id, role: 'customer', version: 0 }, process.env.JWT_SECRET);
  assert.equal((await request('/coupons/validate', 'POST', { code: bounded.code, cartTotal: 100 }, buyerToken)).status, 200);
  assert.equal((await request(managerPath, 'PATCH', { couponLimits: { maxPercent: 5, maxAmount: 25 } }, token)).status, 200);
  assert.equal((await request('/coupons/validate', 'POST', { code: bounded.code, cartTotal: 100 }, buyerToken)).status, 400);
  assert.equal((await request('/owner/logout', 'POST', {}, token)).status, 200);
  assert.equal((await request('/owner/employees', 'GET', undefined, token)).status, 401);
});
