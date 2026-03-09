// routes/orders.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/orderController');
const { customerProtect, staffProtect, managerProtect } = require('../middleware/auth');

router.post('/', customerProtect, c.placeOrder);
router.get('/my', customerProtect, c.getMyOrders);
router.get('/all', staffProtect, c.getAllOrders);
router.get('/manager/all', managerProtect, c.getAllOrders);
router.get('/:id', customerProtect, c.getOrderById);
router.put('/:id/cancel', customerProtect, c.cancelOrder);
router.put('/:id/status', staffProtect, c.updateOrderStatus);

module.exports = router;
