const express = require('express');
const router = express.Router();
const { getSecurityLogs } = require('../controllers/securityController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/logs', protect, admin, getSecurityLogs);

module.exports = router;
