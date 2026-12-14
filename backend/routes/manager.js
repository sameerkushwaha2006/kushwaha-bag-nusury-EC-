const express = require('express');
const router = express.Router();
const { requireSessionHeader, endSession } = require('../utils/authSession');
const authRateLimit = require('../middleware/authRateLimit');
const auth = require('../controllers/managerAuthController');
const analytics = require('../controllers/analyticsController');
const { managerProtect } = require('../middleware/auth');

// Auth
router.post('/setup', authRateLimit('manager-setup', null, 10), auth.setupManager);
router.post('/logout', requireSessionHeader, endSession('manager'));
router.post('/login', requireSessionHeader, authRateLimit('manager-login', 'email', 10), auth.managerLogin);
router.get('/me', managerProtect, auth.getManagerProfile);

// Staff management
router.get('/staff', managerProtect, auth.getAllStaff);
router.post('/staff', managerProtect, auth.addStaff);
router.put('/staff/:staffId', managerProtect, auth.updateStaff);
router.delete('/staff/:staffId', managerProtect, auth.deleteStaff);

// Analytics
router.get('/dashboard', managerProtect, analytics.getDashboard);
router.get('/revenue', managerProtect, analytics.getRevenueChart);
router.get('/top-products', managerProtect, analytics.getTopProducts);
router.get('/category-sales', managerProtect, analytics.getCategorySales);
router.get('/stock-analysis', managerProtect, analytics.getStockAnalysis);

// Customer management
router.get('/customers', managerProtect, analytics.getCustomers);
router.get('/customers/:id', managerProtect, analytics.getCustomerDetail);
router.put('/customers/:id/block', managerProtect, analytics.blockCustomer);
router.put('/customers/:id/unblock', managerProtect, analytics.unblockCustomer);
router.post('/customers/:id/penalty', managerProtect, analytics.issuePenalty);

// Notifications
router.get('/notifications', managerProtect, analytics.getNotifications);
router.put('/notifications/:id/read', managerProtect, analytics.markNotifRead);

module.exports = router;
