const express = require('express');
const router = express.Router();
const {
    getQuestions,
    getQuestionById,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    bulkCreateQuestions
} = require('../controllers/questionController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, getQuestions)
    .post(protect, admin, createQuestion);

router.route('/bulk')
    .post(protect, admin, bulkCreateQuestions);

router.route('/:id')
    .get(protect, getQuestionById)
    .put(protect, admin, updateQuestion)
    .delete(protect, admin, deleteQuestion);

module.exports = router;
