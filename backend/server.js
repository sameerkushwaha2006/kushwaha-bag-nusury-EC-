const { processOrderEmails } = require('./utils/orderEmails');
const { sendRestockAlerts } = require('./utils/restockAlerts');
const express = require('express');
const path = require('node:path');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const cron = require('node-cron');
const connectDB = require('./config/db');
const { checkStockAlerts } = require('./utils/stockChecker');
const { reviewRouter, couponRouter } = require('./routes/reviewsCoupons');

dotenv.config();
connectDB();

const app = express();
app.disable('x-powered-by');
const proxyHops = Number(process.env.TRUST_PROXY_HOPS);
if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops);
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('X-Frame-Options', 'DENY');
  if (req.secure && process.env.NODE_ENV === 'production') {
    res.set('Strict-Transport-Security', 'max-age=31536000');
  }
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});
const defaultOrigins = [
  'http://localhost:5173',
  'https://kushwaha-bag-nusury-ec.vercel.app',
  'https://kushwaha-bag-nusury-ec.onrender.com'
];
const configuredOrigins = (process.env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: configuredOrigins.length ? configuredOrigins : defaultOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

// Routes
app.use('/api/customer/auth', require('./routes/customerAuth'));
app.use('/api/manager', require('./routes/manager'));
app.use('/api/staff/auth', require('./routes/staffAuth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', reviewRouter);
app.use('/api/coupons', couponRouter);

app.get('/healthz', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});

if (process.env.SERVE_STOREFRONT === 'true') {
  const storefront = path.join(__dirname, 'public');
  app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found' }));
  app.use('/assets', express.static(path.join(storefront, 'assets'), {
    index: false, maxAge: '1y', immutable: true
  }));
  app.use(express.static(storefront, { index: false }));
  app.get('/{*path}', (req, res, next) => {
    if (!req.accepts('html') || path.extname(req.path)) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(storefront, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ message: '🌿 Kushwaha Baag Nursury API v1.0' }));
}

// Global error handler
app.use((err, req, res, next) => {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error('API request failed:', err.name);
  res.status(status).json({ success: false, message: status === 500 ? 'Server Error' : 'Invalid request' });
});

// Cron: check stock every 30 minutes
cron.schedule('*/30 * * * *', () => {
  console.log('⏰ Stock alert check...');
  checkStockAlerts();
  sendRestockAlerts().catch(error => console.error('Restock alert check failed:', error.message));
});

if (process.env.BREVO_API_KEY) {
  cron.schedule('*/15 * * * * *', async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      await processOrderEmails();
    } catch (error) {
      console.error('Order email worker failed:', error.name);
    }
  }, { noOverlap: true });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🌿 Server running on port ${PORT}`);
  setTimeout(checkStockAlerts, 3000);
});