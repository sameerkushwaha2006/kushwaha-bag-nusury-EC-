require('dotenv').config();
const mongoose = require('mongoose');
const Manager = require('../models/Manager');

async function provision() {
  const name = process.env.MANAGER_NAME?.trim();
  const email = process.env.MANAGER_EMAIL?.trim().toLowerCase();
  if (!name || !email || !process.env.MONGODB_URI) throw new Error('Missing configuration');
  let password = '';
  for await (const chunk of process.stdin) password += chunk;
  if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Invalid password length');
  await mongoose.connect(process.env.MONGODB_URI);
  if (await Manager.exists({})) throw new Error('Manager exists');
  // A stable bootstrap ID also serializes simultaneous first-time operator invocations.
  await Manager.create({ _id: '000000000000000000000001', name, email, password });
  console.log('Initial manager provisioned');
}

provision().catch(() => {
  console.error('Provisioning failed. Check configuration, password length (12–72 bytes), database and existing accounts.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
