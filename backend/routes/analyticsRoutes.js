const express = require('express');
const router = express.Router();
const {
    getStudentAnalytics,
    getCollegeAnalytics,
    getCompanyAnalytics,
} = require('../controllers/analyticsController');
const { protect, admin, adminOrHr } = require('../middleware/authMiddleware');

// All analytics routes require authentication
router.use(protect);

router.get('/student', getStudentAnalytics);
router.get('/college', admin, getCollegeAnalytics);
router.get('/company', adminOrHr, getCompanyAnalytics);

module.exports = router;
