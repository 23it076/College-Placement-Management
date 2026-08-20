const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true,
        unique: true
    },
    overallScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    formattingScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    skillMatchScore: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    detectedSkills: {
        type: [String],
        default: []
    },
    strengths: {
        type: [String],
        default: []
    },
    weaknesses: {
        type: [String],
        default: []
    },
    ATSImprovementTips: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
