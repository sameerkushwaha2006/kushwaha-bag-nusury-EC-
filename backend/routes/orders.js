// routes/orders.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/orderController');
const { customerProtect, staffProtect, managerProtect } = require('../middleware/auth');

const { deliveryQuote } = require('../utils/delivery');

router.get('/delivery-quote', (req, res) => {
  const subtotal = Number(req.query.subtotal);
  if (!Number.isFinite(subtotal) || subtotal < 0) return res.status(400).json({ message: 'Invalid subtotal' });
  res.json(deliveryQuote(req.query.pincode, subtotal));
});
router.post('/:id/return', customerProtect, c.requestReturn);
router.patch('/:id/return', managerProtect, c.reviewReturn);
router.post('/', customerProtect, c.placeOrder);
router.get('/my', customerProtect, c.getMyOrders);
router.get('/all', staffProtect, c.getAllOrders);
router.get('/manager/all', managerProtect, c.getAllOrders);
router.get('/:id', customerProtect, c.getOrderById);
router.put('/:id/cancel', customerProtect, c.cancelOrder);
router.put('/:id/status', staffProtect, c.updateOrderStatus);

module.exports = router;
