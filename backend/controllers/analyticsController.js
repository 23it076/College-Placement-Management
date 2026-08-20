const mongoose = require('mongoose');
const Student = require('../models/Student');
const Application = require('../models/Application');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const PracticeAttempt = require('../models/PracticeAttempt');
const ContestAttempt = require('../models/ContestAttempt');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const Company = require('../models/Company');

/**
 * @desc    Get individual student placement readiness analytics
 * @route   GET /api/analytics/student
 * @access  Private (Student or Admin)
 */
const getStudentAnalytics = async (req, res, next) => {
    try {
        let studentId = req.user._id;

        // Admins can inspect analytics for any specific student passed in query
        if (req.user.role === 'admin' || req.user.role === 'superadmin') {
            if (req.query.studentId) {
                studentId = req.query.studentId;
            } else if (req.user.role !== 'student') {
                const defaultStudent = await Student.findOne({ role: 'student' }).sort({ createdAt: 1 });
                if (defaultStudent) {
                    studentId = defaultStudent._id;
                }
            }
        }

        const student = await Student.findById(studentId).select('-password');
        if (!student) {
            return res.status(404).json({ message: 'Student profile not found' });
        }


        // 1. Resume Analytics
        const latestResume = await ResumeAnalysis.findOne({ studentId }).sort({ createdAt: -1 });
        const resumeScore = latestResume ? latestResume.overallScore : 0;
        const atsScore = latestResume ? latestResume.formattingScore : 0;

        // 2. Assessment Attempts Analytics
        const assessmentAttempts = await AssessmentAttempt.find({
            studentId,
            status: { $in: ['SUBMITTED', 'AUTO_SUBMITTED'] },
        }).populate('assessmentId', 'title totalMarks passingMarks');

        const totalAssessments = assessmentAttempts.length;
        let passedAssessments = 0;
        let sumScorePercentage = 0;

        assessmentAttempts.forEach((attempt) => {
            const passingMarks = attempt.assessmentId?.passingMarks || 0;
            const totalMarks = attempt.assessmentId?.totalMarks || 100;
            const isPassed = attempt.totalScore >= passingMarks;
            if (isPassed) passedAssessments += 1;

            const percentage = totalMarks > 0 ? (attempt.totalScore / totalMarks) * 100 : 0;
            sumScorePercentage += percentage;
        });

        const assessmentPassRate = totalAssessments > 0 ? Math.round((passedAssessments / totalAssessments) * 100) : 0;
        const avgAssessmentScore = totalAssessments > 0 ? Math.round(sumScorePercentage / totalAssessments) : 0;

        // 3. Practice Hub Analytics
        const practiceAttempts = await PracticeAttempt.find({ studentId });
        let totalPracticeQuestions = 0;
        let totalPracticeCorrect = 0;
        const topicMap = {};

        practiceAttempts.forEach((attempt) => {
            const qCount = attempt.totalQuestions || 0;
            const cCount = attempt.correctAnswers || 0;
            totalPracticeQuestions += qCount;
            totalPracticeCorrect += cCount;

            const topicKey = attempt.topic || 'General';
            if (!topicMap[topicKey]) {
                topicMap[topicKey] = { attempted: 0, correct: 0 };
            }
            topicMap[topicKey].attempted += qCount;
            topicMap[topicKey].correct += cCount;
        });

        const overallPracticeAccuracy = totalPracticeQuestions > 0
            ? Math.round((totalPracticeCorrect / totalPracticeQuestions) * 100)
            : 0;

        const topicAccuracyBreakdown = Object.keys(topicMap).map((topic) => ({
            topic,
            attempted: topicMap[topic].attempted,
            accuracy: topicMap[topic].attempted > 0
                ? Math.round((topicMap[topic].correct / topicMap[topic].attempted) * 100)
                : 0,
        }));

        // 4. Contest Performance Analytics
        const contestAttempts = await ContestAttempt.find({
            studentId,
            status: { $in: ['SUBMITTED', 'AUTO_SUBMITTED'] },
        });

        const contestsParticipated = contestAttempts.length;
        const totalContestPoints = contestAttempts.reduce((acc, curr) => acc + (curr.totalScore || 0), 0);
        const topContestScore = contestAttempts.length > 0
            ? Math.max(...contestAttempts.map((c) => c.totalScore || 0))
            : 0;

        // 5. Job Application Status Funnel
        const applications = await Application.find({ student: studentId }).populate('company', 'name role ctc');
        const applicationStatusCounts = {
            Applied: 0,
            Shortlisted: 0,
            'Aptitude Cleared': 0,
            'Interview Scheduled': 0,
            Selected: 0,
            Rejected: 0,
        };

        applications.forEach((app) => {
            if (applicationStatusCounts[app.status] !== undefined) {
                applicationStatusCounts[app.status] += 1;
            }
        });

        const applicationFunnelRecharts = Object.keys(applicationStatusCounts).map((status) => ({
            name: status,
            count: applicationStatusCounts[status],
        }));

        // 6. Calculate Composite Placement Readiness Index (0 - 100)
        const cgpaComponent = ((student.cgpa || 0) / 10) * 20; // 20%
        const assessmentComponent = (assessmentPassRate / 100) * 25; // 25%
        const practiceComponent = (overallPracticeAccuracy / 100) * 20; // 20%
        const resumeComponent = ((resumeScore || 50) / 100) * 20; // 20%
        const activityComponent = Math.min(15, contestsParticipated * 3 + applications.length * 3); // 15%

        const readinessScore = Math.min(
            100,
            Math.round(cgpaComponent + assessmentComponent + practiceComponent + resumeComponent + activityComponent)
        );

        // Radar chart data structure for Recharts
        const radarData = [
            { subject: 'Academic CGPA', score: Math.round(((student.cgpa || 0) / 10) * 100), fullMark: 100 },
            { subject: 'Assessment Pass Rate', score: assessmentPassRate, fullMark: 100 },
            { subject: 'Practice Accuracy', score: overallPracticeAccuracy, fullMark: 100 },
            { subject: 'Resume Quality', score: resumeScore, fullMark: 100 },
            { subject: 'ATS Alignment', score: atsScore, fullMark: 100 },
        ];

        res.status(200).json({
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                department: student.department,
                cgpa: student.cgpa,
                skills: student.skills,
            },
            readinessScore,
            radarData,
            assessmentStats: {
                totalTaken: totalAssessments,
                passedCount: passedAssessments,
                failedCount: totalAssessments - passedAssessments,
                passRate: assessmentPassRate,
                avgScorePercentage: avgAssessmentScore,
            },
            practiceStats: {
                totalQuestionsAttempted: totalPracticeQuestions,
                totalCorrect: totalPracticeCorrect,
                overallAccuracy: overallPracticeAccuracy,
                topicBreakdown: topicAccuracyBreakdown,
            },
            contestStats: {
                contestsParticipated,
                totalPoints: totalContestPoints,
                topScore: topContestScore,
            },
            resumeStats: {
                overallScore: resumeScore,
                atsScore,
                latestAnalysisDate: latestResume?.createdAt || null,
            },
            applicationStats: {
                totalApplications: applications.length,
                statusCounts: applicationStatusCounts,
                funnelData: applicationFunnelRecharts,
                applications,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get college-wide aggregate analytics across departments
 * @route   GET /api/analytics/college
 * @access  Private (Admin / Superadmin)
 */
const getCollegeAnalytics = async (req, res, next) => {
    try {
        // 1. High-level counts
        const totalStudents = await Student.countDocuments({ role: 'student' });
        const totalCompanies = await Company.countDocuments();
        const totalApplications = await Application.countDocuments();

        // Count unique students who have secured a 'Selected' offer
        const placedStudents = await Application.distinct('student', { status: 'Selected' });
        const placedStudentsCount = placedStudents.length;
        const overallPlacementRate = totalStudents > 0
            ? Math.round((placedStudentsCount / totalStudents) * 100)
            : 0;

        // 2. Department-wise Performance Pipeline
        const departmentMetrics = await Student.aggregate([
            { $match: { role: 'student' } },
            {
                $group: {
                    _id: '$department',
                    totalStudents: { $sum: 1 },
                    avgCgpa: { $avg: '$cgpa' },
                    studentIds: { $push: '$_id' },
                },
            },
            {
                $lookup: {
                    from: 'applications',
                    let: { sIds: '$studentIds' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $in: ['$student', '$$sIds'] },
                                        { $eq: ['$status', 'Selected'] },
                                    ],
                                },
                            },
                        },
                        {
                            $group: {
                                _id: '$student',
                            },
                        },
                    ],
                    as: 'placedRecords',
                },
            },
            {
                $lookup: {
                    from: 'resumeanalyses',
                    let: { sIds: '$studentIds' },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $in: ['$studentId', '$$sIds'] },
                            },
                        },
                        {
                            $group: {
                                _id: null,
                                avgResume: { $avg: '$overallScore' },
                            },
                        },
                    ],
                    as: 'resumeData',
                },
            },
            {
                $lookup: {
                    from: 'assessmentattempts',
                    let: { sIds: '$studentIds' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $in: ['$studentId', '$$sIds'] },
                                        { $in: ['$status', ['SUBMITTED', 'AUTO_SUBMITTED']] },
                                    ],
                                },
                            },
                        },
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                avgScore: { $avg: '$totalScore' },
                            },
                        },
                    ],
                    as: 'assessmentData',
                },
            },
            {
                $project: {
                    department: '$_id',
                    totalStudents: 1,
                    avgCgpa: { $round: ['$avgCgpa', 2] },
                    placedCount: { $size: '$placedRecords' },
                    placementRate: {
                        $round: [
                            {
                                $multiply: [
                                    { $divide: [{ $size: '$placedRecords' }, '$totalStudents'] },
                                    100,
                                ],
                            },
                            1,
                        ],
                    },
                    avgResumeScore: {
                        $round: [
                            { $ifNull: [{ $arrayElemAt: ['$resumeData.avgResume', 0] }, 0] },
                            1,
                        ],
                    },
                    assessmentPassRate: {
                        $round: [
                            { $ifNull: [{ $arrayElemAt: ['$assessmentData.avgScore', 0] }, 0] },
                            1,
                        ],
                    },
                },
            },
            { $sort: { department: 1 } },
        ]);

        // 3. Application Status Distribution Pipeline for Recharts
        const statusDistribution = await Application.aggregate([
            {
                $group: {
                    _id: '$status',
                    value: { $sum: 1 },
                },
            },
            {
                $project: {
                    _id: 0,
                    name: '$_id',
                    value: 1,
                },
            },
        ]);

        res.status(200).json({
            overview: {
                totalStudents,
                totalCompanies,
                totalApplications,
                placedStudentsCount,
                overallPlacementRate,
            },
            departmentMetrics,
            placementTrends: statusDistribution,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get company-specific recruitment funnel analytics
 * @route   GET /api/analytics/company
 * @access  Private (HR or Admin)
 */
const getCompanyAnalytics = async (req, res, next) => {
    try {
        let companyId = req.user.companyId;

        // Admin can pass companyId query parameter
        if (req.user.role === 'admin' || req.user.role === 'superadmin') {
            if (req.query.companyId) {
                companyId = req.query.companyId;
            } else if (!companyId) {
                const firstCompany = await Company.findOne().sort({ createdAt: 1 });
                if (firstCompany) {
                    companyId = firstCompany._id;
                }
            }
        }

        if (!companyId) {
            return res.status(400).json({ message: 'No company specified or associated with user' });
        }


        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({ message: 'Company not found' });
        }

        // 1. Recruitment Funnel Aggregation
        const funnelStages = [
            'Applied',
            'Shortlisted',
            'Aptitude Cleared',
            'Interview Scheduled',
            'Selected',
            'Rejected',
        ];

        const funnelAggregation = await Application.aggregate([
            { $match: { company: new mongoose.Types.ObjectId(companyId) } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                },
            },
        ]);

        const countMap = {};
        funnelAggregation.forEach((item) => {
            countMap[item._id] = item.count;
        });

        const funnelData = funnelStages.map((stage) => ({
            stage,
            count: countMap[stage] || 0,
        }));

        // 2. Department Distribution of Applicants
        const departmentDistribution = await Application.aggregate([
            { $match: { company: new mongoose.Types.ObjectId(companyId) } },
            {
                $lookup: {
                    from: 'students',
                    localField: 'student',
                    foreignField: '_id',
                    as: 'studentInfo',
                },
            },
            { $unwind: '$studentInfo' },
            {
                $group: {
                    _id: '$studentInfo.department',
                    applicantCount: { $sum: 1 },
                    selectedCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
                    },
                    avgCgpa: { $avg: '$studentInfo.cgpa' },
                },
            },
            {
                $project: {
                    _id: 0,
                    department: '$_id',
                    applicantCount: 1,
                    selectedCount: 1,
                    avgCgpa: { $round: ['$avgCgpa', 2] },
                },
            },
        ]);

        const totalCompanyApplications = await Application.countDocuments({ company: companyId });

        res.status(200).json({
            company: {
                id: company._id,
                name: company.name,
                role: company.role,
                ctc: company.ctc,
            },
            totalApplications: totalCompanyApplications,
            funnelData,
            departmentBreakdown: departmentDistribution,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStudentAnalytics,
    getCollegeAnalytics,
    getCompanyAnalytics,
};
