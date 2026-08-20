const mongoose = require('mongoose');

const contestSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a contest title'],
        trim: true,
    },
    description: {
        type: String,
        default: '',
        trim: true,
    },
    bannerUrl: {
        type: String,
        default: '',
    },
    questions: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Question',
        }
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
    negativeMarkingRate: {
        type: Number,
        default: 0.25,
        min: [0, 'Negative marking rate cannot be negative'],
    },
    startTime: {
        type: Date,
        required: [true, 'Contest start time is required'],
        index: true,
    },
    endTime: {
        type: Date,
        required: [true, 'Contest end time is required'],
        validate: {
            validator: function (val) {
                if (this.startTime) {
                    return val > this.startTime;
                }
                return true;
            },
            message: 'Contest end time must be strictly after start time',
        },
        index: true,
    },
    eligibility: {
        minCgpa: {
            type: Number,
            default: 0,
        },
        maxBacklogs: {
            type: Number,
            default: 10,
        },
        branches: {
            type: [String],
            default: [],
        }
    },
    isPublished: {
        type: Boolean,
        default: false,
        index: true,
    }
}, {
    timestamps: true,
});

contestSchema.index({ isPublished: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Contest', contestSchema);
