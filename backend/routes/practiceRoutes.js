const express = require('express');
const router = express.Router();
const {
    getPracticeQuestions,
    submitPracticeAttempt,
    getPracticeStats
} = require('../controllers/practiceController');
const { protect } = require('../middleware/authMiddleware');

router.get('/questions', protect, getPracticeQuestions);
router.post('/submit', protect, submitPracticeAttempt);
router.get('/stats', protect, getPracticeStats);

module.exports = router;
