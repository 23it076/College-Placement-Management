const express = require('express');
const router = express.Router();
const {
    startAttempt,
    submitAttempt,
    getAttemptResult,
    getMyAssessmentResult,
    getAssessmentReport,
    exportAssessmentReportExcel
} = require('../controllers/attemptController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/start', protect, startAttempt);
router.post('/:id/submit', protect, submitAttempt);
router.get('/:id/result', protect, getAttemptResult);
router.get('/assessment/:assessmentId/my-result', protect, getMyAssessmentResult);
router.get('/assessment/:assessmentId/report', protect, admin, getAssessmentReport);
router.get('/assessment/:assessmentId/export', protect, admin, exportAssessmentReportExcel);

module.exports = router;

