const express = require('express');
const router = express.Router();
const { getSecurityLogs, createSecurityEvent } = require('../controllers/securityController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/logs', protect, admin, getSecurityLogs);
router.post('/logs', protect, createSecurityEvent);

module.exports = router;

