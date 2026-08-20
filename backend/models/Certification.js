const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a certification name'],
        trim: true,
    },
    provider: {
        type: String,
        required: [true, 'Please add a provider (e.g. AWS, Coursera)'],
        trim: true,
    },
    targetRole: {
        type: String,
        required: [true, 'Please add a target role alignment'],
        trim: true,
    },
    skillsCovered: {
        type: [String],
        required: [true, 'Please specify the skills covered by this course'],
    },
    difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Beginner',
    },
    estimatedHours: {
        type: Number,
        required: [true, 'Please add estimated time commitment in hours'],
    },
    isFree: {
        type: Boolean,
        default: false,
    },
    officialUrl: {
        type: String,
        required: [true, 'Please add the official course URL'],
        match: [
            /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
            'Please add a valid URL',
        ],
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Certification', certificationSchema);
