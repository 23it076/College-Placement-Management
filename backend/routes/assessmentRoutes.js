const express = require('express');
const router = express.Router();
const {
    getAssessments,
    getAssessmentById,
    createAssessment,
    updateAssessment,
    publishAssessment
} = require('../controllers/assessmentController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, getAssessments)
    .post(protect, admin, createAssessment);

router.route('/:id')
    .get(protect, getAssessmentById)
    .put(protect, admin, updateAssessment);

router.route('/:id/publish')
    .post(protect, admin, publishAssessment);

module.exports = router;
