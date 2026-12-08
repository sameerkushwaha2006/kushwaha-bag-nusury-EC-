const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');
const { OAuth2Client } = require('google-auth-library');
const Customer = require('../models/Customer');
const { customerProtect } = require('../middleware/auth');

const router = express.Router();
const google = new OAuth2Client();
const Challenge = mongoose.model('GoogleCustomerChallenge', new mongoose.Schema({
  _id: String,
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false }));
const bad = (res, status, message) => res.status(status).json({ success: false, message });
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const enabled = () => process.env.GOOGLE_CLIENT_ID?.trim();

router.get('/config', (_req, res) => res.json({ clientId: enabled() || null }));
router.post('/challenge', route(async (_req, res) => {
  if (!enabled()) return bad(res, 503, 'Google sign-in is unavailable');
  const nonce = randomBytes(32).toString('hex');
  await Challenge.create({ _id: nonce, expiresAt: new Date(Date.now() + 5 * 60000) });
  res.set('Cache-Control', 'no-store');
  res.json({ nonce });
}));

function googleIdentity(req, res, next) {
  const { credential, nonce } = req.body || {};
  if (!enabled()) return bad(res, 503, 'Google sign-in is unavailable');
  if (typeof credential !== 'string' || credential.length > 8192 || typeof nonce !== 'string' || !/^[0-9a-f]{64}$/.test(nonce))
    return bad(res, 400, 'Invalid Google sign-in details');
  return google.verifyIdToken({ idToken: credential, audience: enabled() }).then(ticket => {
    const identity = ticket.getPayload();
    if (!identity || identity.nonce !== nonce || !identity.email_verified || typeof identity.sub !== 'string' ||
        !identity.sub || identity.sub.length > 255 || typeof identity.email !== 'string')
      return bad(res, 401, 'Google identity could not be verified');
    const email = identity.email.trim().toLowerCase();
    // Google is authoritative for Gmail and hosted Workspace email identities.
    if (!email.endsWith('@gmail.com') && !identity.hd)
      return bad(res, 403, 'Use a Gmail or Google Workspace account');
    req.googleIdentity = { sub: identity.sub, email, name: identity.name?.trim().slice(0, 100) || email.split('@')[0], nonce };
    next();
  }, () => bad(res, 401, 'Google identity could not be verified'));
}

async function consume(identity) {
  return Challenge.findOneAndDelete({ _id: identity.nonce, expiresAt: { $gt: new Date() } });
}

router.post('/login', route(googleIdentity), route(async (req, res) => {
  const { sub, name, email } = req.googleIdentity;
  let customer = await Customer.findOne({ googleSubject: sub });
  if (!customer) {
    if (await Customer.exists({ email }))
      return bad(res, 409, 'Sign in with your password and link Google from your profile');
    if (req.body.phone === undefined) return res.status(422).json({ success: false, phoneRequired: true });
    if (typeof req.body.phone !== 'string' || !/^\d{10}$/.test(req.body.phone))
      return bad(res, 400, 'Enter a ten-digit phone number');
  }
  if (!await consume(req.googleIdentity)) return bad(res, 401, 'Google sign-in expired. Try again.');
  if (!customer) {
    try {
      customer = await Customer.create({
        googleSubject: sub, name, email, phone: req.body.phone, isEmailVerified: true, password: randomBytes(32).toString('hex'),
      });
    } catch (err) {
      if (err.code === 11000) return bad(res, 409, 'Could not create your account. Sign in to your existing account.');
      throw err;
    }
  }
  if (customer.isBlocked || customer.isActive === false) return bad(res, 403, 'Customer account unavailable');
  const token = jwt.sign({ id: customer.id, role: 'customer', version: customer.sessionVersion }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, token, customer: { _id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, role: 'customer' } });
}));

router.post('/link', customerProtect, route(googleIdentity), route(async (req, res) => {
  const { currentPassword } = req.body;
  const identity = req.googleIdentity;
  const customer = await Customer.findById(req.customer.id).select('+googleSubject');
  if (!customer || !customer.isEmailVerified || identity.email !== customer.email ||
      typeof currentPassword !== 'string' || Buffer.byteLength(currentPassword) > 72 || !(await customer.matchPassword(currentPassword)))
    return bad(res, 403, 'Linking requires your current password and matching verified email');
  if (customer.googleSubject && customer.googleSubject !== identity.sub)
    return bad(res, 409, 'Another Google identity is already linked');
  if (!await consume(identity)) return bad(res, 401, 'Google sign-in expired. Try again.');
  try {
    customer.googleSubject = identity.sub;
    await customer.save();
  } catch (err) {
    if (err.code === 11000 || err.name === 'VersionError') return bad(res, 409, 'Google identity could not be linked');
    throw err;
  }
  res.json({ success: true });
}));

module.exports = router;
