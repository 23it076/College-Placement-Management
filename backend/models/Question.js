const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    questionText: {
        type: String,
        required: [true, 'Please add question text'],
        trim: true,
    },
    options: {
        type: [String],
        required: [true, 'Options are required'],
        validate: [
            function (val) {
                return Array.isArray(val) && val.length >= 2 && val.every(opt => typeof opt === 'string' && opt.trim().length > 0);
            },
            'Question must have at least 2 non-empty options',
        ],
    },
    correctOptionIndex: {
        type: Number,
        required: [true, 'Please specify the correct option index'],
        min: [0, 'Correct option index must be at least 0'],
        validate: {
            validator: function (val) {
                if (this.options && Array.isArray(this.options)) {
                    return val < this.options.length;
                }
                return true;
            },
            message: 'Correct option index must be within the options array bounds',
        },
    },
    explanation: {
        type: String,
        default: '',
        trim: true,
    },
    topic: {
        type: String,
        required: [true, 'Please add a topic/category'],
        enum: ['Aptitude', 'Logical Reasoning', 'Verbal', 'Technical', 'Coding', 'General'],
        default: 'Aptitude',
        index: true,
    },
    subtopic: {
        type: String,
        default: '',
        trim: true,
    },
    tags: {
        type: [String],
        default: [],
    },
    difficulty: {
        type: String,
        enum: ['Easy', 'Medium', 'Hard'],
        default: 'Medium',
        index: true,
    },
    marks: {
        type: Number,
        default: 1,
        min: [0.5, 'Marks must be at least 0.5'],
    },
    negativeMarks: {
        type: Number,
        default: 0,
        min: [0, 'Negative marks cannot be negative'],
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Creator reference is required'],
        index: true,
    },
    isActive: {
        type: Boolean,
        default: true,
        index: true,
    },
}, {
    timestamps: true,
});

// Compound index for querying questions by topic, difficulty, and status
questionSchema.index({ topic: 1, difficulty: 1, isActive: 1 });

/**
 * Question Security Helper:
 * Sanitizes Question object for candidate test views.
 * Removes answer key (correctOptionIndex) and solution explanation.
 */
questionSchema.methods.toStudentJSON = function () {
    const obj = this.toObject ? this.toObject() : { ...this };
    delete obj.correctOptionIndex;
    delete obj.explanation;
    return obj;
};

// Static helper to sanitize an array of questions for candidate responses
questionSchema.statics.toStudentArray = function (questionsArray) {
    if (!Array.isArray(questionsArray)) return [];
    return questionsArray.map(q => {
        if (typeof q.toStudentJSON === 'function') {
            return q.toStudentJSON();
        }
        const copy = { ...q };
        delete copy.correctOptionIndex;
        delete copy.explanation;
        return copy;
    });
};

module.exports = mongoose.model('Question', questionSchema);
