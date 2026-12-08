const express = require('express');
const multer = require('multer');
const router = express.Router();
const catalogue = express.Router();
const c = require('../controllers/productController');
const { staffProtect, checkPermission } = require('../middleware/auth');
const { parseImages, uploadPhotos } = require('../config/cloudinary');

// Public
router.get('/', c.getProducts);
router.get('/categories', c.getCategories);
router.get('/staff/all', staffProtect, c.staffGetProducts);
router.get('/staff/:id', staffProtect, checkPermission('manageProducts'), c.staffGetProduct);
router.get('/:id', c.getProduct);

// Staff only
router.post('/', staffProtect, checkPermission('manageProducts'), parseImages, uploadPhotos, c.createProduct);
router.put('/:id', staffProtect, checkPermission('manageProducts'), parseImages, uploadPhotos, c.updateProduct);
router.delete('/:id', staffProtect, checkPermission('manageProducts'), c.deleteProduct);
router.patch('/:id/stock', staffProtect, checkPermission('manageStock'), c.updateStock);

catalogue.get('/', c.staffGetProducts);
const uploadCatalogue = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 512 * 1024, files: 1, fields: 0 },
}).single('file');
catalogue.post('/import', uploadCatalogue, require('../controllers/catalogueImportController').importProducts);
catalogue.post('/:id/duplicate', c.duplicateProduct);
catalogue.get('/:id', c.staffGetProduct);
catalogue.post('/', parseImages, uploadPhotos, c.createProduct);
catalogue.put('/:id', parseImages, uploadPhotos, c.updateProduct);
catalogue.delete('/:id', c.deleteProduct);

module.exports = { productRoutes: router, catalogueRoutes: catalogue };
