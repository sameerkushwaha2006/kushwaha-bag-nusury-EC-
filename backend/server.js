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
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://kushwaha-bag-nusury-ec.vercel.app',
    'https://kushwaha-bag-nusury-ec.onrender.com'
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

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
  app.use(express.static(storefront, { index: false }));
  app.get('*', (req, res, next) => {
    if (!req.accepts('html') || path.extname(req.path)) return next();
    res.sendFile(path.join(storefront, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ message: '🌿 Kushwaha Baag Nursury API v1.0' }));
}

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server Error' });
});

// Cron: check stock every 30 minutes
cron.schedule('*/30 * * * *', () => {
  console.log('⏰ Stock alert check...');
  checkStockAlerts();
  sendRestockAlerts().catch(error => console.error('Restock alert check failed:', error.message));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🌿 Server running on port ${PORT}`);
  setTimeout(checkStockAlerts, 3000);
});