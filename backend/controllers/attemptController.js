const Assessment = require('../models/Assessment');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const Question = require('../models/Question');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Start an assessment attempt
// @route   POST /api/attempts/start
// @access  Private/Student
const startAttempt = async (req, res) => {
    try {
        const { assessmentId } = req.body;

        if (!assessmentId) {
            return res.status(400).json({ message: 'Assessment ID is required' });
        }

        const assessment = await Assessment.findById(assessmentId);
        if (!assessment || !assessment.isPublished) {
            return res.status(404).json({ message: 'Assessment not found or unavailable' });
        }

        // Check if student is eligible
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
                metadata: { reason: 'Ineligible to start assessment', assessmentId }
            });
            return res.status(403).json({ message: 'You are not eligible for this assessment' });
        }

        // Check if there is an IN_PROGRESS attempt
        const activeAttempt = await AssessmentAttempt.findOne({
            studentId: req.user._id,
            assessmentId,
            status: 'IN_PROGRESS'
        });

        if (activeAttempt) {
            return res.status(200).json(activeAttempt);
        }

        // Check attempt limit
        const previousAttempts = await AssessmentAttempt.countDocuments({
            studentId: req.user._id,
            assessmentId,
            status: { $ne: 'IN_PROGRESS' } // Only count completed/submitted attempts against the limit? Or count all? Wait.
        });

        if (previousAttempts >= assessment.attemptLimit) {
            return res.status(403).json({ message: 'Attempt limit reached for this assessment' });
        }

        const attempt = new AssessmentAttempt({
            studentId: req.user._id,
            assessmentId,
            status: 'IN_PROGRESS',
            startTime: Date.now(),
        });

        const savedAttempt = await attempt.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION', // Maybe should be STUDENT_ACTION, but reusing event types defined
            req,
            targetResource: 'AssessmentAttempt',
            targetResourceId: savedAttempt._id.toString(),
            severity: 'LOW',
            metadata: { action: 'START_ASSESSMENT', assessmentId }
        });

        res.status(201).json(savedAttempt);
    } catch (error) {
        console.error('Start Attempt Error:', error);
        res.status(500).json({ message: 'Server error starting assessment attempt' });
    }
};

// @desc    Submit an assessment attempt
// @route   POST /api/attempts/:id/submit
// @access  Private/Student
const submitAttempt = async (req, res) => {
    try {
        const attemptId = req.params.id;
        const { answers, securityViolations = 0, isAutoSubmit = false } = req.body;

        const attempt = await AssessmentAttempt.findById(attemptId);
        if (!attempt) {
            return res.status(404).json({ message: 'Attempt not found' });
        }

        if (attempt.studentId.toString() !== req.user._id.toString() && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
            return res.status(403).json({ message: 'Not authorized to submit this attempt' });
        }

        if (attempt.status !== 'IN_PROGRESS') {
            return res.status(400).json({ message: 'Attempt is already submitted' });
        }

        const assessment = await Assessment.findById(attempt.assessmentId).populate('questions');
        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        // Validate time
        const now = new Date();
        const startTime = new Date(attempt.startTime);
        const elapsedMinutes = (now - startTime) / (1000 * 60);
        const durationAllowed = assessment.durationMinutes;
        const gracePeriodMinutes = 5; // 5 mins grace period

        // If it took too long, mark as auto-submitted (if it's way past grace period we still accept it but flag it)
        const finalStatus = isAutoSubmit || elapsedMinutes > (durationAllowed + gracePeriodMinutes) ? 'AUTO_SUBMITTED' : 'SUBMITTED';

        // Calculate score
        let totalScore = 0;
        const processedAnswers = [];

        for (const question of assessment.questions) {
            // Find student's answer for this question
            const studentAns = (answers || []).find(a => a.questionId.toString() === question._id.toString());
            
            const selectedOptionIndex = studentAns && studentAns.selectedOptionIndex !== undefined ? studentAns.selectedOptionIndex : -1;
            const timeSpentSeconds = studentAns && studentAns.timeSpentSeconds !== undefined ? studentAns.timeSpentSeconds : 0;

            if (selectedOptionIndex === question.correctOptionIndex) {
                totalScore += question.marks || 1;
            } else if (selectedOptionIndex !== -1) {
                // Wrong answer
                if (question.negativeMarks) {
                    totalScore -= question.negativeMarks;
                } else if (assessment.negativeMarkingRate > 0) {
                    totalScore -= (question.marks || 1) * assessment.negativeMarkingRate;
                }
            }

            processedAnswers.push({
                questionId: question._id,
                selectedOptionIndex,
                timeSpentSeconds
            });
        }

        attempt.answers = processedAnswers;
        attempt.totalScore = totalScore;
        attempt.submitTime = now;
        attempt.status = finalStatus;
        attempt.securityViolations = (attempt.securityViolations || 0) + securityViolations;

        await attempt.save();

        res.json({
            message: 'Assessment submitted successfully',
            attemptId: attempt._id,
            totalScore: assessment.showResultsImmediately ? totalScore : undefined,
            status: finalStatus
        });
    } catch (error) {
        console.error('Submit Attempt Error:', error);
        res.status(500).json({ message: 'Server error submitting assessment attempt' });
    }
};

// @desc    Get assessment attempt result
// @route   GET /api/attempts/:id/result
// @access  Private
const getAttemptResult = async (req, res) => {
    try {
        const attempt = await AssessmentAttempt.findById(req.params.id)
            .populate('assessmentId', 'title description totalMarks passingMarks showResultsImmediately')
            .populate({
                path: 'answers.questionId',
                select: 'questionText options correctOptionIndex explanation topic marks negativeMarks'
            });

        if (!attempt) {
            return res.status(404).json({ message: 'Attempt not found' });
        }

        const isOwner = attempt.studentId.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ message: 'Not authorized to view this result' });
        }

        if (isOwner && attempt.assessmentId && !attempt.assessmentId.showResultsImmediately) {
            // Can't see full results yet
            return res.json({
                _id: attempt._id,
                status: attempt.status,
                startTime: attempt.startTime,
                submitTime: attempt.submitTime,
                message: 'Results are not available immediately for this assessment.'
            });
        }

        res.json(attempt);
    } catch (error) {
        console.error('Get Attempt Result Error:', error);
        res.status(500).json({ message: 'Server error retrieving attempt result' });
    }
};

module.exports = {
    startAttempt,
    submitAttempt,
    getAttemptResult
};
