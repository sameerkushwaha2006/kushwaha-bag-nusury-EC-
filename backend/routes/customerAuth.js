const express = require('express');
const router = express.Router();
const { requireSessionHeader, endSession } = require('../utils/authSession');
const authRateLimit = require('../middleware/authRateLimit');
const c = require('../controllers/customerAuthController');
const { customerProtect } = require('../middleware/auth');

router.post('/register', authRateLimit('customer-register', 'phone', 5), c.register);
router.post('/verify-reg-otp', requireSessionHeader, authRateLimit('customer-verify-reg-otp', 'email', 10), c.verifyRegOtp);
router.post('/logout', requireSessionHeader, endSession('customer'));
router.post('/login', requireSessionHeader, authRateLimit('customer-login', 'phone', 10), c.login);
router.post('/forgot-password', authRateLimit('customer-forgot-password', 'phone', 4), c.forgotPassword);
router.post('/verify-otp', authRateLimit('customer-verify-otp', 'phone', 10), c.verifyOtp);
router.post('/reset-password', authRateLimit('customer-reset-password', 'phone', 10), c.resetPassword);

router.get('/me', customerProtect, c.getMe);
router.put('/profile', customerProtect, c.updateProfile);
router.put('/password', customerProtect, c.changePassword);
router.post('/address', customerProtect, c.addAddress);
router.post('/wishlist/:productId', customerProtect, c.toggleWishlist);

module.exports = router;