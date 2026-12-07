const express = require('express');
const router = express.Router();
const c = require('../controllers/productController');
const { staffProtect, checkPermission } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

// Public
router.get('/', c.getProducts);
router.get('/categories', c.getCategories);
router.get('/staff/all', staffProtect, c.staffGetProducts);
router.get('/staff/:id', staffProtect, checkPermission('manageProducts'), c.staffGetProduct);
router.get('/:id', c.getProduct);

// Staff only
router.post('/', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.createProduct);
router.put('/:id', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.updateProduct);
router.delete('/:id', staffProtect, checkPermission('manageProducts'), c.deleteProduct);
router.patch('/:id/stock', staffProtect, checkPermission('manageStock'), c.updateStock);

module.exports = router;
