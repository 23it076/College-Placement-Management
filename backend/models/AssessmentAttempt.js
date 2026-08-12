const mongoose = require('mongoose');

const assessmentAttemptSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Student ID is required'],
        index: true,
    },
    assessmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Assessment',
        required: [true, 'Assessment ID is required'],
        index: true,
    },
    status: {
        type: String,
        enum: ['IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED'],
        default: 'IN_PROGRESS',
    },
    startTime: {
        type: Date,
        default: Date.now,
        required: true,
    },
    submitTime: {
        type: Date,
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
                default: -1, // -1 or null can represent unattempted
            },
            timeSpentSeconds: {
                type: Number,
                default: 0,
            }
        }
    ],
    totalScore: {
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

// Compound index to quickly find a specific student's attempt for a specific assessment
assessmentAttemptSchema.index({ studentId: 1, assessmentId: 1 });

module.exports = mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
