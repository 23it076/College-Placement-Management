const express = require('express');
const router = express.Router();
const { analyzeResume, getLatestAnalysis } = require('../controllers/resumeAnalysisController');
const { protect } = require('../middleware/authMiddleware');

router.post('/analyze', protect, analyzeResume);
router.get('/latest', protect, getLatestAnalysis);

module.exports = router;
