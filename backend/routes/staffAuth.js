const express = require('express');
const router = express.Router();
const { requireSessionHeader, endSession } = require('../utils/authSession');
const authRateLimit = require('../middleware/authRateLimit');
const { staffLogin, getStaffProfile, staffForgotPassword, staffVerifyOtp, staffResetPassword } = require('../controllers/managerAuthController');
const { staffProtect } = require('../middleware/auth');

router.post('/logout', requireSessionHeader, endSession('staff'));
router.post('/login', requireSessionHeader, authRateLimit('staff-login', 'email', 10), staffLogin);
router.post('/forgot-password', authRateLimit('staff-forgot-password', 'email', 4), staffForgotPassword);
router.post('/verify-otp', authRateLimit('staff-verify-otp', 'email', 10), staffVerifyOtp);
router.post('/reset-password', authRateLimit('staff-reset-password', 'email', 10), staffResetPassword);
router.get('/me', staffProtect, getStaffProfile);

module.exports = router;