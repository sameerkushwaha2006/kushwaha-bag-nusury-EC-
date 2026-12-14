const express = require('express');
const router = express.Router();
const c = require('../controllers/productController');
const purchaseOrders = require('../controllers/purchaseOrderController');
const { customerProtect, staffProtect, checkPermission } = require('../middleware/auth');
const { getCareGuide, identifyPhoto } = require('../controllers/plantCareController');
const { upload } = require('../config/cloudinary');

const multer = require('multer');
const { isEnabled } = require('../utils/plantCareAI');
const photoUpload = multer({ limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } });

router.get('/identification', (req, res) => res.json({ available: isEnabled() }));
router.post('/identification', customerProtect, (req, res, next) => {
  if (!isEnabled()) return res.status(503).json({ message: 'Plant identification is unavailable' });
  photoUpload.single('photo')(req, res, error => {
    if (error) return res.status(400).json({ message: 'Upload one JPEG or PNG photo up to 2 MB' });
    next();
  });
}, identifyPhoto);

// Public
router.get('/', c.getProducts);
router.get('/categories', c.getCategories);
router.get('/home', c.getHomeCatalog);
router.get('/staff/all', staffProtect, c.staffGetProducts);
router.post('/:id/restock-alert', customerProtect, c.addRestockAlert);
router.post('/:id/care-guide', customerProtect, getCareGuide);
router.get('/:id/recommendations', c.getRecommendations);
router.get('/:id', c.getProduct);

// Staff only
router.post('/', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.createProduct);
router.put('/:id', staffProtect, checkPermission('manageProducts'), upload.array('images', 5), c.updateProduct);
router.delete('/:id', staffProtect, checkPermission('manageProducts'), c.deleteProduct);
router.get('/:id/stock/movements', staffProtect, checkPermission('manageStock'), c.getStockMovements);
router.post('/:id/stock/movements', staffProtect, checkPermission('manageStock'), c.addStockMovement);
router.get('/:id/purchase-orders', staffProtect, checkPermission('manageStock'), purchaseOrders.list);
router.post('/:id/purchase-orders', staffProtect, checkPermission('manageStock'), purchaseOrders.create);
router.patch('/:id/purchase-orders/:orderId', staffProtect, checkPermission('manageStock'), purchaseOrders.close);
router.patch('/:id/stock', staffProtect, checkPermission('manageStock'), c.updateStock);

module.exports = router;
