const express = require('express');
const router = express.Router();
const { staffLogin, getStaffProfile, staffForgotPassword, staffVerifyOtp, staffResetPassword } = require('../controllers/managerAuthController');
const { logout, staffProtect } = require('../middleware/auth');

router.post('/login', staffLogin);
router.post('/forgot-password', staffForgotPassword);
router.post('/verify-otp', staffVerifyOtp);
router.post('/reset-password', staffResetPassword);
router.get('/me', staffProtect, getStaffProfile);

router.post('/logout', staffProtect, logout('staff'));

module.exports = router;