const jwt = require('jsonwebtoken');

function cookieSessions() {
  return process.env.AUTH_COOKIE_SESSIONS === 'true';
}

function cookieName(role) {
  return `kbn_${role}_session`;
}

function cookieOptions() {
  return { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api' };
}

function issueSession(res, role, token) {
  if (!cookieSessions()) return { token };
  const { exp } = jwt.decode(token);
  res.cookie(cookieName(role), token, { ...cookieOptions(), expires: new Date(exp * 1000) });
  return {};
}

function readSession(req, role) {
  if (!cookieSessions()) return /^Bearer ([^\s]+)$/.exec(req.get('Authorization') || '')?.[1];
  const prefix = `${cookieName(role)}=`;
  return req.get('Cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length);
}

function requireSessionHeader(req, res, next) {
  if (cookieSessions() && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Nursery-Session') !== '1') {
    return res.status(403).json({ success: false, message: 'Invalid session request' });
  }
  next();
}

function endSession(role) {
  return (req, res) => {
    res.clearCookie(cookieName(role), cookieOptions());
    res.status(204).end();
  };
}

module.exports = { issueSession, readSession, requireSessionHeader, endSession };
