// routes/orders.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/orderController');
const { customerProtect, staffProtect, managerProtect, checkPermission } = require('../middleware/auth');

const { bookingOptions } = require('../utils/deliveryBooking');
const { deliveryQuote } = require('../utils/delivery');

router.get('/delivery-quote', async (req, res, next) => {
  const subtotal = Number(req.query.subtotal);
  if (!Number.isFinite(subtotal) || subtotal < 0) return res.status(400).json({ message: 'Invalid subtotal' });
  try {
    const quote = deliveryQuote(req.query.pincode, subtotal);
    res.json({ ...quote, booking: await bookingOptions(req.query.pincode, req.query.date) });
  } catch (error) { next(error); }
});
router.post('/:id/return', customerProtect, c.requestReturn);
router.patch('/:id/return', managerProtect, c.reviewReturn);
router.post('/', customerProtect, c.placeOrder);
router.get('/my', customerProtect, c.getMyOrders);
router.get('/all', staffProtect, checkPermission('manageOrders'), c.getAllOrders);
router.get('/manager/all', managerProtect, c.getAllOrders);
router.get('/:id', customerProtect, c.getOrderById);
router.put('/:id/cancel', customerProtect, c.cancelOrder);
router.put('/:id/status', staffProtect, checkPermission('manageOrders'), c.updateOrderStatus);

module.exports = router;
