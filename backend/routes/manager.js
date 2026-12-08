const express = require('express');
const router = express.Router();
const auth = require('../controllers/managerAuthController');
const analytics = require('../controllers/analyticsController');
const { logout, managerProtect, managerPermission } = require('../middleware/auth');

// Auth
router.post('/login', auth.managerLogin);
router.get('/me', managerProtect, auth.getManagerProfile);

// Legacy installations can manage staff until Owner provisioning is complete.
async function legacyStaffAdministration(req, res, next) {
  try {
    if (await require('../models/Owner').exists({}))
      return res.status(403).json({ success: false, message: 'Employee changes require the Owner account' });
    next();
  } catch (err) { next(err); }
}

// Staff management
router.get('/staff', managerProtect, auth.getAllStaff);
router.post('/staff', managerProtect, legacyStaffAdministration, auth.addStaff);
router.put('/staff/:staffId', managerProtect, legacyStaffAdministration, auth.updateStaff);
router.delete('/staff/:staffId', managerProtect, legacyStaffAdministration, auth.deleteStaff);

// Analytics
router.get('/dashboard', managerProtect, managerPermission('reports'), analytics.getDashboard);
router.get('/revenue', managerProtect, managerPermission('reports'), analytics.getRevenueChart);
router.get('/top-products', managerProtect, managerPermission('reports'), analytics.getTopProducts);
router.get('/category-sales', managerProtect, managerPermission('reports'), analytics.getCategorySales);
router.get('/stock-analysis', managerProtect, managerPermission('inventory'), analytics.getStockAnalysis);

// Customer management
router.get('/customers', managerProtect, managerPermission('customers'), analytics.getCustomers);
router.get('/customers/:id', managerProtect, managerPermission('customers'), analytics.getCustomerDetail);
router.put('/customers/:id/block', managerProtect, managerPermission('customers'), analytics.blockCustomer);
router.put('/customers/:id/unblock', managerProtect, managerPermission('customers'), analytics.unblockCustomer);
router.post('/customers/:id/penalty', managerProtect, managerPermission('customers'), analytics.issuePenalty);

// Notifications
router.get('/notifications', managerProtect, managerPermission('notifications'), analytics.getNotifications);
router.put('/notifications/:id/read', managerProtect, managerPermission('notifications'), analytics.markNotifRead);

router.post('/logout', managerProtect, logout('manager'));

router.use('/categories', managerProtect, managerPermission('catalogue'), require('./categories').categoryManagement);

module.exports = router;
