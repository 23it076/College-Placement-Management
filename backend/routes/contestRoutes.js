const express = require('express');
const router = express.Router();
const {
    createContest,
    getContests,
    getContestById,
    joinContest,
    submitContestAttempt,
    getContestLeaderboard
} = require('../controllers/contestController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/', protect, admin, createContest);
router.get('/', protect, getContests);
router.get('/:id', protect, getContestById);
router.post('/:id/join', protect, joinContest);
router.post('/:id/submit', protect, submitContestAttempt);
router.get('/:id/leaderboard', protect, getContestLeaderboard);

module.exports = router;
