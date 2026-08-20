const Question = require('../models/Question');
const PracticeAttempt = require('../models/PracticeAttempt');

// @desc    Get practice questions filtered by topic and difficulty
// @route   GET /api/practice/questions
// @access  Private
const getPracticeQuestions = async (req, res) => {
    try {
        const { topic, difficulty, limit = 10 } = req.query;

        const query = { isActive: true };

        if (topic && topic !== 'All') {
            query.topic = topic;
        }

        if (difficulty && difficulty !== 'All') {
            query.difficulty = difficulty;
        }

        const maxLimit = Math.min(parseInt(limit, 10) || 10, 50);

        // Fetch matching questions
        const questions = await Question.find(query);

        // Shuffle questions randomly
        const shuffled = questions.sort(() => 0.5 - Math.random());
        const selectedQuestions = shuffled.slice(0, maxLimit);

        // Sanitize output for practice session (hide correct answer & explanation until submitted)
        const sanitizedQuestions = selectedQuestions.map(q => {
            if (typeof q.toStudentJSON === 'function') {
                return q.toStudentJSON();
            }
            return {
                _id: q._id,
                questionText: q.questionText,
                options: q.options,
                topic: q.topic,
                subtopic: q.subtopic,
                difficulty: q.difficulty,
                marks: q.marks,
            };
        });

        res.json({
            count: sanitizedQuestions.length,
            questions: sanitizedQuestions
        });
    } catch (error) {
        console.error('Get Practice Questions Error:', error);
        res.status(500).json({ message: 'Server error retrieving practice questions' });
    }
};

// @desc    Submit practice answers and get detailed immediate feedback & step-by-step explanations
// @route   POST /api/practice/submit
// @access  Private
const submitPracticeAttempt = async (req, res) => {
    try {
        const {
            topic = 'All',
            difficulty = 'All',
            timeSpentSeconds = 0,
            answers = []
        } = req.body;

        if (!Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({ message: 'Practice submission must include an array of answers' });
        }

        let correctCount = 0;
        const processedAnswers = [];
        const detailedFeedback = [];

        for (const item of answers) {
            if (!item.questionId) continue;

            const question = await Question.findById(item.questionId);
            if (!question) continue;

            const selectedIndex = typeof item.selectedOptionIndex === 'number' ? item.selectedOptionIndex : -1;
            const isCorrect = selectedIndex === question.correctOptionIndex;

            if (isCorrect) {
                correctCount++;
            }

            processedAnswers.push({
                questionId: question._id,
                selectedOptionIndex: selectedIndex,
                isCorrect
            });

            detailedFeedback.push({
                questionId: question._id,
                questionText: question.questionText,
                options: question.options,
                selectedOptionIndex: selectedIndex,
                correctOptionIndex: question.correctOptionIndex,
                isCorrect,
                explanation: question.explanation || 'No step-by-step explanation provided for this question.',
                topic: question.topic,
                difficulty: question.difficulty
            });
        }

        const totalQuestions = detailedFeedback.length;
        if (totalQuestions === 0) {
            return res.status(400).json({ message: 'No valid practice questions were found for evaluation' });
        }

        const scorePercentage = Math.round((correctCount / totalQuestions) * 100);

        const practiceAttempt = new PracticeAttempt({
            studentId: req.user._id,
            topic,
            difficulty,
            totalQuestions,
            correctAnswers: correctCount,
            score: scorePercentage,
            timeSpentSeconds: parseInt(timeSpentSeconds, 10) || 0,
            answers: processedAnswers,
            completedAt: new Date()
        });

        const savedAttempt = await practiceAttempt.save();

        res.status(201).json({
            message: 'Practice attempt submitted successfully',
            attemptId: savedAttempt._id,
            totalQuestions,
            correctAnswers: correctCount,
            accuracyPercentage: scorePercentage,
            score: scorePercentage,
            timeSpentSeconds: savedAttempt.timeSpentSeconds,
            detailedFeedback
        });
    } catch (error) {
        console.error('Submit Practice Attempt Error:', error);
        res.status(500).json({ message: 'Server error evaluating practice submission' });
    }
};

// @desc    Get student's practice performance statistics & analytics
// @route   GET /api/practice/stats
// @access  Private
const getPracticeStats = async (req, res) => {
    try {
        const studentId = req.user._id;

        const attempts = await PracticeAttempt.find({ studentId }).sort({ completedAt: -1 });

        const totalSessions = attempts.length;
        let totalQuestionsAttempted = 0;
        let totalCorrect = 0;
        let totalTimeSpentSeconds = 0;
        const topicMap = {};

        attempts.forEach(att => {
            totalQuestionsAttempted += att.totalQuestions || 0;
            totalCorrect += att.correctAnswers || 0;
            totalTimeSpentSeconds += att.timeSpentSeconds || 0;

            const t = att.topic || 'General';
            if (!topicMap[t]) {
                topicMap[t] = {
                    sessions: 0,
                    totalQuestions: 0,
                    correctAnswers: 0,
                };
            }
            topicMap[t].sessions += 1;
            topicMap[t].totalQuestions += att.totalQuestions || 0;
            topicMap[t].correctAnswers += att.correctAnswers || 0;
        });

        const overallAccuracy = totalQuestionsAttempted > 0 
            ? Math.round((totalCorrect / totalQuestionsAttempted) * 100) 
            : 0;

        const topicBreakdown = Object.keys(topicMap).map(t => {
            const data = topicMap[t];
            const accuracy = data.totalQuestions > 0 
                ? Math.round((data.correctAnswers / data.totalQuestions) * 100) 
                : 0;
            return {
                topic: t,
                sessions: data.sessions,
                totalQuestions: data.totalQuestions,
                correctAnswers: data.correctAnswers,
                accuracyPercentage: accuracy
            };
        });

        const recentAttempts = attempts.slice(0, 10).map(att => ({
            _id: att._id,
            topic: att.topic,
            difficulty: att.difficulty,
            totalQuestions: att.totalQuestions,
            correctAnswers: att.correctAnswers,
            score: att.score,
            timeSpentSeconds: att.timeSpentSeconds,
            completedAt: att.completedAt
        }));

        res.json({
            totalSessions,
            totalQuestionsAttempted,
            totalCorrect,
            overallAccuracy,
            totalTimeSpentSeconds,
            topicBreakdown,
            recentAttempts
        });
    } catch (error) {
        console.error('Get Practice Stats Error:', error);
        res.status(500).json({ message: 'Server error fetching practice analytics' });
    }
};

module.exports = {
    getPracticeQuestions,
    submitPracticeAttempt,
    getPracticeStats
};
