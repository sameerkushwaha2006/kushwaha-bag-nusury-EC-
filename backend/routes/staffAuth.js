const express = require('express');
const router = express.Router();
const { staffLogin, getStaffProfile } = require('../controllers/managerAuthController');
const { staffProtect } = require('../middleware/auth');

router.post('/login', staffLogin);
router.get('/me', staffProtect, getStaffProfile);

module.exports = router;
