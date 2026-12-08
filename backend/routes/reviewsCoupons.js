// routes/reviews.js
const express = require('express');
const r1 = express.Router();
const rc = require('../controllers/reviewCouponController');
const { customerProtect, staffProtect, checkPermission } = require('../middleware/auth');

r1.get('/:productId', rc.getReviews);
r1.post('/:productId', customerProtect, rc.addReview);

// routes/coupons.js
const r2 = express.Router();
r2.post('/validate', customerProtect, rc.validateCoupon);
r2.get('/', staffProtect, checkPermission('manageCoupons'), rc.getCoupons);
r2.post('/', staffProtect, checkPermission('manageCoupons'), rc.createCoupon);
r2.put('/:id', staffProtect, checkPermission('manageCoupons'), rc.updateCoupon);
r2.delete('/:id', staffProtect, checkPermission('manageCoupons'), rc.deleteCoupon);

const couponManagement = express.Router();
couponManagement.get('/', rc.getCoupons);
couponManagement.post('/', rc.createCoupon);
couponManagement.put('/:id', rc.updateCoupon);
couponManagement.delete('/:id', rc.deleteCoupon);

module.exports = { reviewRouter: r1, couponRouter: r2, couponManagement };
