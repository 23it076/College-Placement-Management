const express = require('express');
const router = express.Router();
const {
    startAttempt,
    submitAttempt,
    getAttemptResult
} = require('../controllers/attemptController');
const { protect } = require('../middleware/authMiddleware');

router.post('/start', protect, startAttempt);
router.post('/:id/submit', protect, submitAttempt);
router.get('/:id/result', protect, getAttemptResult);

module.exports = router;
