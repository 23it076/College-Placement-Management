const mongoose = require('mongoose');

const contestAttemptSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Student ID is required'],
        index: true,
    },
    contestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contest',
        required: [true, 'Contest ID is required'],
        index: true,
    },
    status: {
        type: String,
        enum: ['IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'DISQUALIFIED'],
        default: 'IN_PROGRESS',
        index: true,
    },
    startTime: {
        type: Date,
        default: Date.now,
        required: true,
    },
    submitTime: {
        type: Date,
    },
    timeSpentSeconds: {
        type: Number,
        default: 0,
    },
    answers: [
        {
            questionId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Question',
                required: true,
            },
            selectedOptionIndex: {
                type: Number,
                default: -1,
            },
            isCorrect: {
                type: Boolean,
                default: false,
            },
            marksAwarded: {
                type: Number,
                default: 0,
            }
        }
    ],
    totalScore: {
        type: Number,
        default: 0,
    },
    correctCount: {
        type: Number,
        default: 0,
    },
    incorrectCount: {
        type: Number,
        default: 0,
    },
    securityViolations: {
        type: Number,
        default: 0,
    }
}, {
    timestamps: true,
});

// Single candidate per contest attempt constraint
contestAttemptSchema.index({ contestId: 1, studentId: 1 }, { unique: true });

// Optimized tie-breaker leaderboard compound index
contestAttemptSchema.index({ contestId: 1, totalScore: -1, timeSpentSeconds: 1, submitTime: 1 });

module.exports = mongoose.model('ContestAttempt', contestAttemptSchema);
