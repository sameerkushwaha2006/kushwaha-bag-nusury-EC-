// routes/reviews.js
const express = require('express');
const r1 = express.Router();
const rc = require('../controllers/reviewCouponController');
const { customerProtect, staffProtect, checkPermission } = require('../middleware/auth');

r1.get('/:productId', rc.getReviews);
r1.post('/:productId', customerProtect, rc.addReview);

async function legacyCouponAccess(_req, res, next) {
  try {
    if (await require('../models/Owner').exists({}))
      return res.status(403).json({ success: false, message: 'Coupon administration is limited to the Owner and delegated Managers' });
    next();
  } catch (err) { next(err); }
}

// routes/coupons.js
const r2 = express.Router();
r2.post('/validate', customerProtect, rc.validateCoupon);
r2.get('/', staffProtect, checkPermission('manageCoupons'), legacyCouponAccess, rc.getCoupons);
r2.post('/', staffProtect, checkPermission('manageCoupons'), legacyCouponAccess, rc.createCoupon);
r2.put('/:id', staffProtect, checkPermission('manageCoupons'), legacyCouponAccess, rc.updateCoupon);
r2.delete('/:id', staffProtect, checkPermission('manageCoupons'), legacyCouponAccess, rc.deleteCoupon);

const couponManagement = express.Router();
couponManagement.get('/', rc.getCoupons);
couponManagement.post('/', rc.createCoupon);
couponManagement.put('/:id', rc.updateCoupon);
couponManagement.delete('/:id', rc.deleteCoupon);

module.exports = { reviewRouter: r1, couponRouter: r2, couponManagement };
