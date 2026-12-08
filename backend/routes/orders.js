// routes/orders.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/orderController');
const { customerProtect, staffProtect, managerProtect, managerPermission, checkPermission } = require('../middleware/auth');

router.post('/', customerProtect, c.placeOrder);
router.get('/my', customerProtect, c.getMyOrders);
router.get('/all', staffProtect, checkPermission('manageOrders'), c.getAllOrders);
router.get('/manager/all', managerProtect, managerPermission('orders'), c.getAllOrders);
router.get('/:id', customerProtect, c.getOrderById);
router.post('/:id/return-request', customerProtect, c.requestReturn);
router.put('/:id/cancel', customerProtect, c.cancelOrder);
router.put('/:id/status', staffProtect, checkPermission('manageOrders'), c.updateOrderStatus);

module.exports = router;
