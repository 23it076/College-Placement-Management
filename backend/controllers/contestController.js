const Contest = require('../models/Contest');
const ContestAttempt = require('../models/ContestAttempt');
const Question = require('../models/Question');
const { logSecurityEvent } = require('../utils/auditLogger');

// Helper to determine contest status
const getContestStatus = (startTime, endTime) => {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now < start) return 'UPCOMING';
    if (now >= start && now <= end) return 'ACTIVE';
    return 'COMPLETED';
};

// @desc    Create a new competitive aptitude contest
// @route   POST /api/contests
// @access  Private/Admin
const createContest = async (req, res) => {
    try {
        const {
            title,
            description = '',
            bannerUrl = '',
            questionIds = [],
            durationMinutes,
            startTime,
            endTime,
            negativeMarkingRate = 0.25,
            eligibility = {}
        } = req.body;

        if (!title || !durationMinutes || !startTime || !endTime) {
            return res.status(400).json({ message: 'Title, duration, startTime, and endTime are required' });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (end <= start) {
            return res.status(400).json({ message: 'End time must be strictly after start time' });
        }

        let totalMarks = 0;
        const validQuestionIds = [];

        if (Array.isArray(questionIds) && questionIds.length > 0) {
            const questions = await Question.find({ _id: { $in: questionIds } });
            questions.forEach(q => {
                validQuestionIds.push(q._id);
                totalMarks += (q.marks || 1);
            });
        }

        const contest = new Contest({
            title,
            description,
            bannerUrl,
            questions: validQuestionIds,
            createdBy: req.user._id,
            durationMinutes: parseInt(durationMinutes, 10),
            totalMarks,
            negativeMarkingRate: parseFloat(negativeMarkingRate) || 0.25,
            startTime: start,
            endTime: end,
            eligibility: {
                minCgpa: eligibility.minCgpa || 0,
                maxBacklogs: eligibility.maxBacklogs || 10,
                branches: eligibility.branches || []
            },
            isPublished: req.body.isPublished || false
        });

        const savedContest = await contest.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'Contest',
            targetResourceId: savedContest._id.toString(),
            severity: 'LOW',
            metadata: { action: 'CREATE_CONTEST', title }
        });

        res.status(201).json(savedContest);
    } catch (error) {
        console.error('Create Contest Error:', error);
        res.status(500).json({ message: 'Server error creating contest' });
    }
};

// @desc    Get all published contests (with dynamic status)
// @route   GET /api/contests
// @access  Private
const getContests = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';
        const query = isAdmin ? {} : { isPublished: true };

        const contests = await Contest.find(query)
            .populate('createdBy', 'name email')
            .sort({ startTime: 1 });

        const formattedContests = contests.map(c => {
            const status = getContestStatus(c.startTime, c.endTime);
            return {
                _id: c._id,
                title: c.title,
                description: c.description,
                bannerUrl: c.bannerUrl,
                questionCount: c.questions ? c.questions.length : 0,
                durationMinutes: c.durationMinutes,
                totalMarks: c.totalMarks,
                negativeMarkingRate: c.negativeMarkingRate,
                startTime: c.startTime,
                endTime: c.endTime,
                eligibility: c.eligibility,
                isPublished: c.isPublished,
                status // UPCOMING, ACTIVE, COMPLETED
            };
        });

        res.json(formattedContests);
    } catch (error) {
        console.error('Get Contests Error:', error);
        res.status(500).json({ message: 'Server error retrieving contests' });
    }
};

// @desc    Get contest details by ID
// @route   GET /api/contests/:id
// @access  Private
const getContestById = async (req, res) => {
    try {
        const contest = await Contest.findById(req.params.id)
            .populate('questions')
            .populate('createdBy', 'name email');

        if (!contest) {
            return res.status(404).json({ message: 'Contest not found' });
        }

        const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';
        if (!contest.isPublished && !isAdmin) {
            return res.status(403).json({ message: 'Contest is not published' });
        }

        const status = getContestStatus(contest.startTime, contest.endTime);

        // Sanitize question solutions if requested by candidate during upcoming/active status
        const questionsSanitized = (contest.questions || []).map(q => {
            if (!isAdmin && status !== 'COMPLETED') {
                return {
                    _id: q._id,
                    questionText: q.questionText,
                    options: q.options,
                    topic: q.topic,
                    subtopic: q.subtopic,
                    difficulty: q.difficulty,
                    marks: q.marks
                };
            }
            return q;
        });

        res.json({
            ...contest.toObject(),
            status,
            questions: questionsSanitized
        });
    } catch (error) {
        console.error('Get Contest By ID Error:', error);
        res.status(500).json({ message: 'Server error fetching contest' });
    }
};

// @desc    Join & start contest attempt (strictly enforced window)
// @route   POST /api/contests/:id/join
// @access  Private/Student
const joinContest = async (req, res) => {
    try {
        const contestId = req.params.id;
        const contest = await Contest.findById(contestId);

        if (!contest || !contest.isPublished) {
            return res.status(404).json({ message: 'Contest not found or unavailable' });
        }

        const now = new Date();
        const start = new Date(contest.startTime);
        const end = new Date(contest.endTime);

        // Block joining before start time
        if (now < start) {
            return res.status(403).json({ message: 'Contest has not started yet' });
        }

        // Block late joins after contest end timestamp
        if (now > end) {
            return res.status(403).json({ message: 'Contest has already ended. Late joins are not permitted.' });
        }

        // Eligibility check
        const isCgpaEligible = (req.user.cgpa || 0) >= (contest.eligibility.minCgpa || 0);
        const isBacklogEligible = (req.user.backlogs || 0) <= (contest.eligibility.maxBacklogs || 10);
        const isBranchEligible = !contest.eligibility.branches || 
                                 contest.eligibility.branches.length === 0 || 
                                 contest.eligibility.branches.includes(req.user.department);

        if (!isCgpaEligible || !isBacklogEligible || !isBranchEligible) {
            return res.status(403).json({ message: 'You do not meet the eligibility requirements for this contest' });
        }

        // Check existing attempt
        let attempt = await ContestAttempt.findOne({
            studentId: req.user._id,
            contestId
        });

        if (attempt) {
            if (attempt.status !== 'IN_PROGRESS') {
                return res.status(403).json({ message: 'You have already participated in this contest' });
            }
            return res.json(attempt);
        }

        // Create new attempt
        attempt = new ContestAttempt({
            studentId: req.user._id,
            contestId,
            status: 'IN_PROGRESS',
            startTime: now
        });

        const savedAttempt = await attempt.save();

        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'ContestAttempt',
            targetResourceId: savedAttempt._id.toString(),
            severity: 'LOW',
            metadata: { action: 'JOIN_CONTEST', contestId }
        });

        res.status(201).json(savedAttempt);
    } catch (error) {
        console.error('Join Contest Error:', error);
        res.status(500).json({ message: 'Server error joining contest' });
    }
};

// @desc    Submit contest attempt (evaluates score & records time spent)
// @route   POST /api/contests/:id/submit
// @access  Private/Student
const submitContestAttempt = async (req, res) => {
    try {
        const contestId = req.params.id;
        const { answers = [], securityViolations = 0 } = req.body;

        const contest = await Contest.findById(contestId).populate('questions');
        if (!contest) {
            return res.status(404).json({ message: 'Contest not found' });
        }

        const attempt = await ContestAttempt.findOne({
            studentId: req.user._id,
            contestId
        });

        if (!attempt) {
            return res.status(404).json({ message: 'Contest attempt record not found' });
        }

        if (attempt.status !== 'IN_PROGRESS') {
            return res.status(400).json({ message: 'Contest attempt is already submitted' });
        }

        const now = new Date();
        const globalEnd = new Date(contest.endTime);
        const graceMs = 2 * 60 * 1000; // 2 minutes grace period for network latency

        // Late submission strict block past global end timestamp + grace
        const isLateSubmission = now.getTime() > (globalEnd.getTime() + graceMs);
        const finalStatus = isLateSubmission ? 'AUTO_SUBMITTED' : 'SUBMITTED';

        let totalScore = 0;
        let correctCount = 0;
        let incorrectCount = 0;
        const processedAnswers = [];

        for (const question of contest.questions) {
            const userAns = (answers || []).find(a => a.questionId && a.questionId.toString() === question._id.toString());
            const selectedIdx = userAns && typeof userAns.selectedOptionIndex === 'number' ? userAns.selectedOptionIndex : -1;

            let isCorrect = false;
            let marksAwarded = 0;

            if (selectedIdx === question.correctOptionIndex) {
                isCorrect = true;
                marksAwarded = question.marks || 1;
                correctCount++;
                totalScore += marksAwarded;
            } else if (selectedIdx !== -1) {
                incorrectCount++;
                if (question.negativeMarks) {
                    marksAwarded = -question.negativeMarks;
                } else if (contest.negativeMarkingRate > 0) {
                    marksAwarded = -(question.marks || 1) * contest.negativeMarkingRate;
                }
                totalScore += marksAwarded;
            }

            processedAnswers.push({
                questionId: question._id,
                selectedOptionIndex: selectedIdx,
                isCorrect,
                marksAwarded
            });
        }

        const timeSpentSeconds = Math.max(0, Math.round((now - new Date(attempt.startTime)) / 1000));

        attempt.answers = processedAnswers;
        attempt.totalScore = Math.max(0, totalScore);
        attempt.correctCount = correctCount;
        attempt.incorrectCount = incorrectCount;
        attempt.submitTime = now;
        attempt.timeSpentSeconds = timeSpentSeconds;
        attempt.securityViolations = (attempt.securityViolations || 0) + securityViolations;
        attempt.status = finalStatus;

        await attempt.save();

        res.json({
            message: 'Contest attempt submitted successfully',
            attemptId: attempt._id,
            totalScore: attempt.totalScore,
            correctCount,
            timeSpentSeconds,
            status: finalStatus
        });
    } catch (error) {
        console.error('Submit Contest Attempt Error:', error);
        res.status(500).json({ message: 'Server error submitting contest attempt' });
    }
};

// @desc    Get contest leaderboard with speed & accuracy tie-breaking logic
// @route   GET /api/contests/:id/leaderboard
// @access  Private
const getContestLeaderboard = async (req, res) => {
    try {
        const contestId = req.params.id;
        const { department } = req.query;

        const contest = await Contest.findById(contestId);
        if (!contest) {
            return res.status(404).json({ message: 'Contest not found' });
        }

        // Fetch completed/submitted attempts
        let attempts = await ContestAttempt.find({
            contestId,
            status: { $in: ['SUBMITTED', 'AUTO_SUBMITTED'] }
        }).populate('studentId', 'name email department cgpa');

        // Filter by branch if department query provided
        if (department && department !== 'All') {
            attempts = attempts.filter(att => att.studentId && att.studentId.department === department);
        }

        // TIE-BREAKING ALGORITHM:
        // 1. totalScore DESCENDING (Primary)
        // 2. timeSpentSeconds ASCENDING (Secondary: candidate who finished faster ranks higher)
        // 3. submitTime ASCENDING (Tertiary: candidate who submitted earlier ranks higher)
        // 4. securityViolations ASCENDING (Fewer violations ranks higher)
        attempts.sort((a, b) => {
            if (b.totalScore !== a.totalScore) {
                return b.totalScore - a.totalScore;
            }
            if (a.timeSpentSeconds !== b.timeSpentSeconds) {
                return a.timeSpentSeconds - b.timeSpentSeconds;
            }
            if (a.submitTime && b.submitTime) {
                return new Date(a.submitTime) - new Date(b.submitTime);
            }
            return (a.securityViolations || 0) - (b.securityViolations || 0);
        });

        // Compute rank indices
        const leaderboard = attempts.map((att, index) => ({
            rank: index + 1,
            studentId: att.studentId ? att.studentId._id : null,
            name: att.studentId ? att.studentId.name : 'N/A',
            email: att.studentId ? att.studentId.email : 'N/A',
            department: att.studentId ? att.studentId.department : 'N/A',
            totalScore: att.totalScore,
            correctCount: att.correctCount,
            timeSpentSeconds: att.timeSpentSeconds,
            submitTime: att.submitTime,
            securityViolations: att.securityViolations || 0,
            status: att.status
        }));

        res.json({
            contest: {
                _id: contest._id,
                title: contest.title,
                totalMarks: contest.totalMarks,
                durationMinutes: contest.durationMinutes,
                startTime: contest.startTime,
                endTime: contest.endTime,
                status: getContestStatus(contest.startTime, contest.endTime)
            },
            totalParticipants: leaderboard.length,
            leaderboard
        });
    } catch (error) {
        console.error('Get Contest Leaderboard Error:', error);
        res.status(500).json({ message: 'Server error retrieving contest leaderboard' });
    }
};

module.exports = {
    createContest,
    getContests,
    getContestById,
    joinContest,
    submitContestAttempt,
    getContestLeaderboard
};
