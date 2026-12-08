const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const cron = require('node-cron');
const connectDB = require('./config/db');
const { RuntimeConfigurationError, validateRuntime } = require('./config/runtime');
const { checkStockAlerts } = require('./utils/stockChecker');
const { reviewRouter, couponRouter } = require('./routes/reviewsCoupons');



const app = express();
app.disable('x-powered-by');
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (Number.isInteger(proxyHops) && proxyHops >= 1 && proxyHops <= 3) app.set('trust proxy', proxyHops);
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  });
  if (req.headers.authorization || /^\/api\/(owner|manager|staff|customer|employees|orders)(\/|$)/.test(req.path))
    res.set('Cache-Control', 'private, no-store');
  next();
});
const defaultOrigins = ['http://localhost:5173', 'https://kushwaha-bag-nusury-ec.vercel.app', 'https://kushwaha-bag-nusury-ec.onrender.com'];
const origins = process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map(origin => origin.trim()) : defaultOrigins;
app.use(cors({ origin: origins }));
app.set('query parser', 'simple');
const { customerPayments, ownerPayments, razorpayWebhook } = require('./routes/gatewayPayments');
app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json', limit: '128kb' }), razorpayWebhook);
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: false }));

const { rateLimit } = require('express-rate-limit');
const authPaths = [
  '/api/customer/auth/register', '/api/customer/auth/verify-reg-otp', '/api/customer/auth/login',
  '/api/customer/auth/forgot-password', '/api/customer/auth/verify-otp', '/api/customer/auth/reset-password',
  '/api/owner/login', '/api/employees/activate',
  '/api/manager/login', '/api/staff/auth/login', '/api/staff/auth/forgot-password',
  '/api/staff/auth/verify-otp', '/api/staff/auth/reset-password',
];
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Try again later.' },
});
app.put('/api/customer/auth/profile', authLimiter);
app.post(['/api/customer/auth/google/challenge', '/api/customer/auth/google/login', '/api/customer/auth/google/link'], authLimiter);
app.use('/api/customer/auth/google', require('./routes/googleCustomer'));
app.post(authPaths, authLimiter, (req, res, next) => {
  if (!req.body || Array.isArray(req.body) || Object.values(req.body).some(value => typeof value !== 'string'))
    return res.status(400).json({ success: false, message: 'Invalid authentication request' });
  next();
}, require('./middleware/challengeLimits').challengeLimits);

const { ownerRoutes, activationRoutes, ownerProtect } = require('./routes/owner');
const { productRoutes, catalogueRoutes } = require('./routes/products');
const { customerProtect, managerProtect, managerPermission, staffProtect } = require('./middleware/auth');
app.use('/api/customer/payments', customerProtect, customerPayments);
app.use('/api/owner/payments', ownerProtect, ownerPayments);
const { supervisorTasks, personalTasks } = require('./routes/workTasks');
const { bookingCustomer, bookingOperations, bookingClinicians } = require('./routes/maliBookings');
function requireBookingPermission(permission) {
  return (req, res, next) => {
    if (req.manager.permissions?.[permission] !== true)
      return res.status(403).json({ success: false, message: 'Booking permission required' });
    next();
  };
}
app.use('/api/customer/bookings', customerProtect, bookingCustomer);
app.use('/api/owner/bookings', ownerProtect, bookingOperations);
app.use('/api/manager/bookings', managerProtect, requireBookingPermission('bookings'), bookingOperations);
function consultation(req, _res, next) {
  req.consultation = true;
  next();
}
app.use('/api/customer/consultations', customerProtect, consultation, bookingCustomer);
app.use('/api/owner/consultations', ownerProtect, consultation, bookingOperations);
app.use('/api/manager/consultations', managerProtect, requireBookingPermission('plantDoctor'), consultation, bookingOperations);
app.use('/api/staff/consultations', staffProtect, consultation, bookingClinicians);
const { projectCustomer, projectOperations } = require('./routes/gardenProjects');
app.use('/api/customer/garden-projects', customerProtect, projectCustomer);
app.use('/api/owner/garden-projects', ownerProtect, projectOperations);
app.use('/api/manager/garden-projects', managerProtect, requireBookingPermission('gardenProjects'), projectOperations);
const accounting = require('./routes/accounting');
app.use('/api/owner/accounting', ownerProtect, accounting);
app.use('/api/manager/accounting', managerProtect, requireBookingPermission('accounting'), accounting);
const { supportCustomer, supportOperations } = require('./routes/support');
app.use('/api/customer/support', customerProtect, supportCustomer);
app.use('/api/owner/support', ownerProtect, supportOperations);
app.use('/api/manager/support', managerProtect, requireBookingPermission('support'), supportOperations);
const { plantCustomer, plantOwner } = require('./routes/plantIntelligence');
app.use('/api/customer/plant-guide', customerProtect, plantCustomer);
app.use('/api/owner/plant-guide', ownerProtect, plantOwner);
const demandForecast = require('./routes/demandForecast');
app.use('/api/owner/demand', ownerProtect, demandForecast);
app.use('/api/manager/demand', managerProtect, requireBookingPermission('reports'), demandForecast);
const operations = require('./controllers/orderController');
app.get('/api/owner/orders', ownerProtect, operations.getAllOrders);
app.put('/api/owner/orders/:id/status', ownerProtect, operations.updateOrderStatus);
app.put('/api/manager/orders/:id/status', managerProtect, managerPermission('orders'), operations.updateOrderStatus);
const { couponManagement } = require('./routes/reviewsCoupons');
app.use('/api/owner/coupons', ownerProtect, couponManagement);
app.use('/api/manager/coupons', managerProtect, managerPermission('coupons'), (req, res, next) => {
  if (req.manager.permissions?.coupons !== true || !req.manager.couponLimits)
    return res.status(403).json({ success: false, message: 'Owner-approved coupon limits are required' });
  next();
}, couponManagement);
const stockLedger = require('./routes/stockLedger');
app.use('/api/owner/inventory', ownerProtect, stockLedger);
app.use('/api/manager/inventory', managerProtect, managerPermission('inventory'), stockLedger);
const posRoutes = require('./routes/pos');
app.use('/api/owner/pos', ownerProtect, posRoutes);
app.use('/api/manager/pos', managerProtect, managerPermission('pos'), posRoutes);
app.use('/api/owner/tasks', ownerProtect, supervisorTasks);
app.use('/api/manager/tasks', managerProtect, managerPermission('tasks'), supervisorTasks);
app.use('/api/staff/tasks', staffProtect, personalTasks);
app.get('/api/owner/overview', ownerProtect, require('./controllers/analyticsController').getDashboard);
app.use('/api/owner/catalogue', ownerProtect, catalogueRoutes);
app.use('/api/manager/catalogue', managerProtect, managerPermission('catalogue'), catalogueRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/employees', activationRoutes);

// Routes
app.use('/api/customer/auth', require('./routes/customerAuth'));
app.use('/api/manager', require('./routes/manager'));
app.use('/api/staff/auth', require('./routes/staffAuth'));
app.use('/api/delivery', require('./routes/delivery'));
app.use('/api/categories', require('./routes/categories').categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', reviewRouter);
app.use('/api/coupons', couponRouter);

app.get('/healthz', (_req, res) => res.set('Cache-Control', 'no-store').json({ status: 'alive' }));
app.get('/readyz', (_req, res) => {
  const ready = !app.locals.draining && mongoose.connection.readyState === 1;
  res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
});
app.get('/', (req, res) => res.json({ message: '🌿 Kushwaha Baag Nursury API v1.0' }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const invalid = ['ValidationError', 'CastError', 'MulterError'].includes(err.name);
  const status = invalid ? 400 : (err.status >= 400 && err.status < 600 ? err.status : 500);
  console.error('Request failed', { method: req.method, status, type: err.name });
  res.status(status).json({ success: false, message: status < 500 ? 'Invalid request' : 'Service unavailable' });
});

async function start() {
  const port = validateRuntime(process.env);
  await connectDB();
  let initialCheck;
  let schedule;
  const server = app.listen(port, () => {
    console.log('Nursery API listening on port', port);
    if (process.env.STOCK_ALERTS_ENABLED !== 'false') {
      initialCheck = setTimeout(checkStockAlerts, 3000);
      schedule = cron.schedule('*/30 * * * *', checkStockAlerts);
    }
  });
  server.once('error', error => {
    console.error('API listener unavailable', { type: error.code || error.name });
    process.exit(1);
  });

  function shutdown() {
    if (app.locals.draining) return;
    app.locals.draining = true;
    clearTimeout(initialCheck);
    schedule?.stop();
    const deadline = setTimeout(() => process.exit(1), 15000);
    deadline.unref();
    server.close(async error => {
      if (error) console.error('API shutdown encountered an HTTP error');
      try { await mongoose.disconnect(); }
      catch { console.error('Database disconnect did not complete'); process.exitCode = 1; }
      finally {
        clearTimeout(deadline);
        if (error) process.exitCode = 1;
      }
    });
  }

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

if (require.main === module) {
  start().catch(error => {
    console.error('API startup failed', { type: error.name });
    if (error instanceof RuntimeConfigurationError) console.error(error.message);
    process.exit(1);
  });
}
module.exports = app;
