require('dotenv').config();
const mongoose = require('mongoose');
const Owner = require('../models/Owner');

async function provision() {
  const name = process.env.OWNER_NAME?.trim();
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !process.env.MONGODB_URI ||
      !/^[A-Z2-7]{32,64}$/.test(process.env.OWNER_TOTP_SECRET || '')) throw new Error('Configuration incomplete');
  let password = '';
  for await (const chunk of process.stdin) password += chunk;
  if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Password length invalid');
  await mongoose.connect(process.env.MONGODB_URI);
  if (await Owner.exists({})) throw new Error('Owner exists');
  await Owner.create({ _id: '000000000000000000000002', name, email, password });
  console.log('Owner provisioned');
}

provision().catch(() => {
  console.error('Provisioning failed. Check Owner configuration, password, database and existing accounts.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
