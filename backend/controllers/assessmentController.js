const Assessment = require('../models/Assessment');
const Question = require('../models/Question');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Get all assessments
// @route   GET /api/assessments
// @access  Private (Admins see all, students see only eligible and published)
const getAssessments = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const skip = (page - 1) * limit;

        const query = {};
        const isAdminOrSuper = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');

        if (!isAdminOrSuper) {
            // Students can only see published assessments
            query.isPublished = true;

            // Student eligibility criteria
            query['eligibility.minCgpa'] = { $lte: req.user.cgpa || 0 };
            query['eligibility.maxBacklogs'] = { $gte: req.user.backlogs || 0 };

            // Branch match: empty/missing branch array means open to all
            query.$or = [
                { 'eligibility.branches': { $exists: false } },
                { 'eligibility.branches': { $size: 0 } },
                { 'eligibility.branches': req.user.department }
            ];
        } else {
            // Admins can filter by published status
            if (req.query.isPublished !== undefined) {
                query.isPublished = req.query.isPublished === 'true';
            }
            if (req.query.type) {
                query.type = req.query.type;
            }
        }

        const total = await Assessment.countDocuments(query);
        const assessments = await Assessment.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate({
                path: 'questions',
                select: '-correctOptionIndex -explanation' // By default, don't expose answer keys in list view
            });

        res.json({
            success: true,
            count: assessments.length,
            total,
            page,
            pages: Math.ceil(total / limit) || 1,
            data: assessments
        });
    } catch (error) {
        console.error('Get Assessments Error:', error);
        res.status(500).json({ message: 'Server error retrieving assessments' });
    }
};

// @desc    Get single assessment by ID
// @route   GET /api/assessments/:id
// @access  Private (Admins see all, students see only if eligible and published, sanitized questions)
const getAssessmentById = async (req, res) => {
    try {
        const assessment = await Assessment.findById(req.params.id).populate('questions');

        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        const isAdminOrSuper = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');

        if (!isAdminOrSuper) {
            // Enforce student rules
            if (!assessment.isPublished) {
                return res.status(404).json({ message: 'Assessment not found' });
            }

            // Check eligibility
            const isCgpaEligible = (req.user.cgpa || 0) >= (assessment.eligibility.minCgpa || 0);
            const isBacklogEligible = (req.user.backlogs || 0) <= (assessment.eligibility.maxBacklogs || 0);
            const isBranchEligible = !assessment.eligibility.branches || 
                                     assessment.eligibility.branches.length === 0 || 
                                     assessment.eligibility.branches.includes(req.user.department);

            if (!isCgpaEligible || !isBacklogEligible || !isBranchEligible) {
                logSecurityEvent({
                    eventType: 'ROLE_ACCESS_DENIED',
                    req,
                    success: false,
                    severity: 'MEDIUM',
                    metadata: { reason: 'Student attempted ineligible assessment access', assessmentId: assessment._id.toString() }
                });
                return res.status(403).json({ message: 'You are not eligible for this assessment' });
            }

            // Sanitize populated questions for student
            const sanitizedQuestions = Question.toStudentArray(assessment.questions);
            
            // Return sanitized assessment object
            const assessmentObject = assessment.toObject();
            assessmentObject.questions = sanitizedQuestions;
            return res.json(assessmentObject);
        }

        // Admins get full unsanitized assessment details
        res.json(assessment);
    } catch (error) {
        console.error('Get Assessment By ID Error:', error);
        res.status(500).json({ message: 'Server error retrieving assessment' });
    }
};

// @desc    Create a new assessment
// @route   POST /api/assessments
// @access  Private/Admin
const createAssessment = async (req, res) => {
    try {
        const {
            title,
            description,
            type,
            questions,
            durationMinutes,
            totalMarks,
            passingMarks,
            negativeMarkingRate,
            schedule,
            eligibility,
            attemptLimit,
            randomizeQuestions,
            randomizeOptions,
            showResultsImmediately
        } = req.body;

        const assessment = new Assessment({
            title,
            description,
            type,
            questions: questions || [],
            createdBy: req.user._id,
            durationMinutes,
            totalMarks,
            passingMarks,
            negativeMarkingRate,
            schedule,
            eligibility,
            attemptLimit,
            randomizeQuestions,
            randomizeOptions,
            showResultsImmediately
        });

        const createdAssessment = await assessment.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Assessment',
            targetResourceId: createdAssessment._id.toString(),
            severity: 'LOW',
            metadata: { action: 'CREATE_ASSESSMENT', title }
        });

        res.status(201).json(createdAssessment);
    } catch (error) {
        console.error('Create Assessment Error:', error);
        res.status(400).json({ message: error.message || 'Server error creating assessment' });
    }
};

// @desc    Update assessment details
// @route   PUT /api/assessments/:id
// @access  Private/Admin
const updateAssessment = async (req, res) => {
    try {
        const assessment = await Assessment.findById(req.params.id);

        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        const fieldsToUpdate = [
            'title', 'description', 'type', 'questions', 'durationMinutes',
            'totalMarks', 'passingMarks', 'negativeMarkingRate', 'schedule',
            'eligibility', 'attemptLimit', 'randomizeQuestions', 'randomizeOptions',
            'showResultsImmediately', 'isPublished'
        ];

        fieldsToUpdate.forEach(field => {
            if (req.body[field] !== undefined) {
                assessment[field] = req.body[field];
            }
        });

        const updatedAssessment = await assessment.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Assessment',
            targetResourceId: updatedAssessment._id.toString(),
            severity: 'LOW',
            metadata: { action: 'UPDATE_ASSESSMENT' }
        });

        res.json(updatedAssessment);
    } catch (error) {
        console.error('Update Assessment Error:', error);
        res.status(400).json({ message: error.message || 'Server error updating assessment' });
    }
};

// @desc    Publish an assessment
// @route   POST /api/assessments/:id/publish
// @access  Private/Admin
const publishAssessment = async (req, res) => {
    try {
        const assessment = await Assessment.findById(req.params.id);

        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        // Do not publish assessments without at least one valid question attached
        if (!assessment.questions || assessment.questions.length === 0) {
            return res.status(400).json({ message: 'Cannot publish assessment with no questions attached' });
        }

        assessment.isPublished = true;
        const publishedAssessment = await assessment.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Assessment',
            targetResourceId: publishedAssessment._id.toString(),
            severity: 'MEDIUM',
            metadata: { action: 'PUBLISH_ASSESSMENT' }
        });

        res.json(publishedAssessment);
    } catch (error) {
        console.error('Publish Assessment Error:', error);
        res.status(500).json({ message: 'Server error publishing assessment' });
    }
};

module.exports = {
    getAssessments,
    getAssessmentById,
    createAssessment,
    updateAssessment,
    publishAssessment
};
