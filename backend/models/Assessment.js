const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add an assessment title'],
        trim: true,
    },
    description: {
        type: String,
        default: '',
        trim: true,
    },
    type: {
        type: String,
        enum: ['official_exam', 'practice_set', 'contest'],
        default: 'official_exam',
        index: true,
    },
    questions: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Question',
        },
    ],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Creator reference is required'],
        index: true,
    },
    durationMinutes: {
        type: Number,
        required: [true, 'Please specify duration in minutes'],
        min: [1, 'Duration must be at least 1 minute'],
    },
    totalMarks: {
        type: Number,
        default: 0,
        min: [0, 'Total marks cannot be negative'],
    },
    passingMarks: {
        type: Number,
        default: 0,
        min: [0, 'Passing marks cannot be negative'],
    },
    negativeMarkingRate: {
        type: Number,
        default: 0,
        min: [0, 'Negative marking rate cannot be negative'],
        max: [1, 'Negative marking rate cannot exceed 1.0 (100%)'],
    },
    schedule: {
        startTime: {
            type: Date,
        },
        endTime: {
            type: Date,
            validate: {
                validator: function (val) {
                    if (this.schedule && this.schedule.startTime && val) {
                        return val > this.schedule.startTime;
                    }
                    return true;
                },
                message: 'Schedule end time must be after start time',
            },
        },
    },
    eligibility: {
        branches: {
            type: [String],
            default: [],
        },
        minCgpa: {
            type: Number,
            default: 0,
            min: [0, 'Minimum CGPA cannot be negative'],
            max: [10, 'Minimum CGPA cannot exceed 10.0'],
        },
        maxBacklogs: {
            type: Number,
            default: 0,
            min: [0, 'Max backlogs cannot be negative'],
        },
    },
    attemptLimit: {
        type: Number,
        default: 1,
        min: [1, 'Attempt limit must be at least 1'],
    },
    isPublished: {
        type: Boolean,
        default: false,
        index: true,
    },
    randomizeQuestions: {
        type: Boolean,
        default: true,
    },
    randomizeOptions: {
        type: Boolean,
        default: true,
    },
    showResultsImmediately: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

// Compound index for querying published assessments by type
assessmentSchema.index({ isPublished: 1, type: 1 });

// Compound index for scheduled time range queries
assessmentSchema.index({ 'schedule.startTime': 1, 'schedule.endTime': 1 });

module.exports = mongoose.model('Assessment', assessmentSchema);
