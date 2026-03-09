// routes/customerAuth.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/customerAuthController');
const { customerProtect } = require('../middleware/auth');

router.post('/register', c.register);
router.post('/login', c.login);
router.get('/me', customerProtect, c.getMe);
router.put('/profile', customerProtect, c.updateProfile);
router.put('/password', customerProtect, c.changePassword);
router.post('/address', customerProtect, c.addAddress);
router.post('/wishlist/:productId', customerProtect, c.toggleWishlist);

module.exports = router;
