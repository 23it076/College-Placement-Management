const Question = require('../models/Question');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Get all questions
// @route   GET /api/questions
// @access  Private (Sanitized for students/HR, full details for admin/superadmin)
const getQuestions = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const skip = (page - 1) * limit;

        const query = {};

        // Filtering
        if (req.query.topic) {
            query.topic = req.query.topic;
        }
        if (req.query.difficulty) {
            query.difficulty = req.query.difficulty;
        }
        if (req.query.subtopic) {
            query.subtopic = req.query.subtopic;
        }

        // Student/HR access vs Admin/Superadmin access
        const isAdminOrSuper = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');

        if (!isAdminOrSuper) {
            // Students/HR can only see active questions
            query.isActive = true;
        } else if (req.query.isActive !== undefined) {
            query.isActive = req.query.isActive === 'true';
        }

        // Text Search
        if (req.query.search) {
            query.questionText = { $regex: req.query.search, $options: 'i' };
        }

        const total = await Question.countDocuments(query);
        const questions = await Question.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        let data = questions;
        if (!isAdminOrSuper) {
            data = Question.toStudentArray(questions);
        }

        res.json({
            success: true,
            count: data.length,
            total,
            page,
            pages: Math.ceil(total / limit) || 1,
            data
        });
    } catch (error) {
        console.error('Get Questions Error:', error);
        res.status(500).json({ message: 'Server error retrieving questions' });
    }
};

// @desc    Get single question by ID
// @route   GET /api/questions/:id
// @access  Private (Sanitized for students/HR, full details for admin/superadmin)
const getQuestionById = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);

        if (!question) {
            return res.status(404).json({ message: 'Question not found' });
        }

        // Student/HR can only see active questions
        const isAdminOrSuper = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');
        if (!isAdminOrSuper && !question.isActive) {
            return res.status(404).json({ message: 'Question not found' });
        }

        let responseData = question;
        if (!isAdminOrSuper) {
            responseData = question.toStudentJSON();
        }

        res.json(responseData);
    } catch (error) {
        console.error('Get Question By ID Error:', error);
        res.status(500).json({ message: 'Server error retrieving question' });
    }
};

// @desc    Create a new question
// @route   POST /api/questions
// @access  Private/Admin (Admin/Superadmin only)
const createQuestion = async (req, res) => {
    try {
        const {
            questionText,
            options,
            correctOptionIndex,
            explanation,
            topic,
            subtopic,
            tags,
            difficulty,
            marks,
            negativeMarks,
            isActive
        } = req.body;

        const question = new Question({
            questionText,
            options,
            correctOptionIndex,
            explanation,
            topic,
            subtopic,
            tags,
            difficulty,
            marks,
            negativeMarks,
            isActive,
            createdBy: req.user._id
        });

        const createdQuestion = await question.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Question',
            targetResourceId: createdQuestion._id.toString(),
            severity: 'LOW',
            metadata: { action: 'CREATE_QUESTION', topic, difficulty }
        });

        res.status(201).json(createdQuestion);
    } catch (error) {
        console.error('Create Question Error:', error);
        res.status(400).json({ message: error.message || 'Server error creating question' });
    }
};

// @desc    Update a question
// @route   PUT /api/questions/:id
// @access  Private/Admin (Admin/Superadmin only)
const updateQuestion = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);

        if (!question) {
            return res.status(404).json({ message: 'Question not found' });
        }

        const fieldsToUpdate = [
            'questionText', 'options', 'correctOptionIndex', 'explanation',
            'topic', 'subtopic', 'tags', 'difficulty', 'marks', 'negativeMarks', 'isActive'
        ];

        fieldsToUpdate.forEach(field => {
            if (req.body[field] !== undefined) {
                question[field] = req.body[field];
            }
        });

        const updatedQuestion = await question.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Question',
            targetResourceId: updatedQuestion._id.toString(),
            severity: 'LOW',
            metadata: { action: 'UPDATE_QUESTION' }
        });

        res.json(updatedQuestion);
    } catch (error) {
        console.error('Update Question Error:', error);
        res.status(400).json({ message: error.message || 'Server error updating question' });
    }
};

// @desc    Delete a question
// @route   DELETE /api/questions/:id
// @access  Private/Admin (Admin/Superadmin only)
const deleteQuestion = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);

        if (!question) {
            return res.status(404).json({ message: 'Question not found' });
        }

        await question.deleteOne();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Question',
            targetResourceId: req.params.id,
            severity: 'MEDIUM',
            metadata: { action: 'DELETE_QUESTION' }
        });

        res.json({ message: 'Question removed successfully' });
    } catch (error) {
        console.error('Delete Question Error:', error);
        res.status(500).json({ message: 'Server error deleting question' });
    }
};

// @desc    Bulk create questions
// @route   POST /api/questions/bulk
// @access  Private/Admin (Admin/Superadmin only)
const bulkCreateQuestions = async (req, res) => {
    try {
        const { questions } = req.body;

        if (!questions || !Array.isArray(questions) || questions.length === 0) {
            return res.status(400).json({ message: 'Please provide an array of questions' });
        }

        // Add createdBy field to each question
        const questionsToInsert = questions.map(q => ({
            ...q,
            createdBy: req.user._id
        }));

        const result = await Question.insertMany(questionsToInsert);

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Question',
            severity: 'MEDIUM',
            metadata: { action: 'BULK_CREATE_QUESTIONS', count: result.length }
        });

        res.status(201).json({
            message: `Successfully created ${result.length} questions`,
            createdCount: result.length,
            questions: result
        });
    } catch (error) {
        console.error('Bulk Question Creation Error:', error);
        res.status(400).json({ message: error.message || 'Server error during bulk question creation' });
    }
};

module.exports = {
    getQuestions,
    getQuestionById,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    bulkCreateQuestions
};
