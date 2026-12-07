const express = require('express');
const router = express.Router();
const c = require('../controllers/customerAuthController');
const { logout, customerProtect } = require('../middleware/auth');

router.post('/register', c.register);
router.post('/verify-reg-otp', c.verifyRegOtp);
router.post('/login', c.login);
router.post('/forgot-password', c.forgotPassword);
router.post('/verify-otp', c.verifyOtp);
router.post('/reset-password', c.resetPassword);

router.get('/me', customerProtect, c.getMe);
router.put('/profile', customerProtect, c.updateProfile);
router.put('/password', customerProtect, c.changePassword);
router.post('/address', customerProtect, c.addAddress);
router.post('/wishlist/:productId', customerProtect, c.toggleWishlist);

router.post('/logout', customerProtect, logout('customer'));

module.exports = router;