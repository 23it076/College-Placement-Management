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

// @desc    Get assessment report (all attempts for an assessment)
// @route   GET /api/attempts/assessment/:assessmentId/report
// @access  Private/Admin
const getAssessmentReport = async (req, res) => {
    try {
        const { assessmentId } = req.params;

        const assessment = await Assessment.findById(assessmentId);
        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        const attempts = await AssessmentAttempt.find({ assessmentId })
            .populate('studentId', 'name email department cgpa')
            .sort({ totalScore: -1, submitTime: 1 });

        res.json({
            assessment: {
                _id: assessment._id,
                title: assessment.title,
                totalMarks: assessment.totalMarks,
                passingMarks: assessment.passingMarks,
                durationMinutes: assessment.durationMinutes
            },
            totalCandidates: attempts.length,
            attempts
        });
    } catch (error) {
        console.error('Get Assessment Report Error:', error);
        res.status(500).json({ message: 'Server error generating assessment report' });
    }
};

// @desc    Export assessment report to Excel spreadsheet
// @route   GET /api/attempts/assessment/:assessmentId/export
// @access  Private/Admin
const exportAssessmentReportExcel = async (req, res) => {
    try {
        const ExcelJS = require('exceljs');
        const { assessmentId } = req.params;

        const assessment = await Assessment.findById(assessmentId);
        if (!assessment) {
            return res.status(404).json({ message: 'Assessment not found' });
        }

        const attempts = await AssessmentAttempt.find({ assessmentId })
            .populate('studentId', 'name email department cgpa')
            .sort({ totalScore: -1, submitTime: 1 });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Assessment Report');

        worksheet.columns = [
            { header: 'Rank', key: 'rank', width: 8 },
            { header: 'Student Name', key: 'name', width: 25 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Department', key: 'department', width: 20 },
            { header: 'Score', key: 'score', width: 12 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Result', key: 'result', width: 12 },
            { header: 'Violations', key: 'violations', width: 12 },
            { header: 'Submitted At', key: 'submittedAt', width: 22 },
        ];

        // Style header row
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '1E293B' },
        };

        attempts.forEach((att, index) => {
            const isPassed = att.totalScore >= (assessment.passingMarks || 0);
            worksheet.addRow({
                rank: index + 1,
                name: att.studentId ? att.studentId.name : 'N/A',
                email: att.studentId ? att.studentId.email : 'N/A',
                department: att.studentId ? att.studentId.department : 'N/A',
                score: att.totalScore,
                status: att.status,
                result: isPassed ? 'PASSED' : 'FAILED',
                violations: att.securityViolations || 0,
                submittedAt: att.submitTime ? new Date(att.submitTime).toLocaleString() : 'In Progress'
            });
        });

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="Assessment_Report_${assessment._id}.xlsx"`
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Export Assessment Report Error:', error);
        res.status(500).json({ message: 'Server error exporting assessment report' });
    }
};

// @desc    Get current student's latest attempt result for an assessment
// @route   GET /api/attempts/assessment/:assessmentId/my-result
// @access  Private/Student
const getMyAssessmentResult = async (req, res) => {
    try {
        const { assessmentId } = req.params;
        const studentId = req.user._id;

        const attempt = await AssessmentAttempt.findOne({
            assessmentId,
            studentId,
            status: { $in: ['SUBMITTED', 'AUTO_SUBMITTED'] }
        })
            .sort({ submitTime: -1, createdAt: -1 })
            .populate('assessmentId', 'title description totalMarks passingMarks showResultsImmediately')
            .populate({
                path: 'answers.questionId',
                select: 'questionText options correctOptionIndex explanation topic marks negativeMarks'
            });

        if (!attempt) {
            return res.status(404).json({ message: 'No completed attempt found for this assessment' });
        }

        if (attempt.assessmentId && !attempt.assessmentId.showResultsImmediately) {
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
        console.error('Get My Assessment Result Error:', error);
        res.status(500).json({ message: 'Server error retrieving your assessment result' });
    }
};

module.exports = {
    startAttempt,
    submitAttempt,
    getAttemptResult,
    getMyAssessmentResult,
    getAssessmentReport,
    exportAssessmentReportExcel
};

