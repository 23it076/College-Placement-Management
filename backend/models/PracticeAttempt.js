const mongoose = require('mongoose');

const practiceAttemptSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Student ID is required'],
        index: true,
    },
    topic: {
        type: String,
        required: [true, 'Topic is required'],
        default: 'All',
        index: true,
    },
    difficulty: {
        type: String,
        enum: ['Easy', 'Medium', 'Hard', 'All'],
        default: 'All',
        index: true,
    },
    totalQuestions: {
        type: Number,
        required: [true, 'Total questions count is required'],
        min: 0,
    },
    correctAnswers: {
        type: Number,
        required: [true, 'Correct answers count is required'],
        min: 0,
    },
    score: {
        type: Number,
        required: [true, 'Score is required'],
        default: 0,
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
                required: true,
                default: false,
            }
        }
    ],
    completedAt: {
        type: Date,
        default: Date.now,
    }
}, {
    timestamps: true,
});

practiceAttemptSchema.index({ studentId: 1, topic: 1 });
practiceAttemptSchema.index({ studentId: 1, completedAt: -1 });

module.exports = mongoose.model('PracticeAttempt', practiceAttemptSchema);
