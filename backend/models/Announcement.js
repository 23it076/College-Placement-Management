const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add an announcement title'],
        trim: true,
    },
    content: {
        type: String,
        required: [true, 'Please add announcement content'],
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Medium',
    },
    targetBranches: {
        type: [String], // Array of departments e.g. ['Computer Science', 'Information Technology']. If empty/missing, it is global to all branches.
        default: [],
    },
    targetBatch: {
        type: Number, // Targeted graduation year/batch e.g. 2026. If empty/missing, it applies to all batches.
    },
    minCgpa: {
        type: Number, // Minimum CGPA requirement to view. If empty/missing, no CGPA restriction.
    },
    creatorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student', // In our DB structure, admin users are stored in the Student collection with role='admin'
        required: true,
    },
    attachmentUrl: {
        type: String,
        default: '',
    },
    expiresAt: {
        type: Date, // Optional expiration date. Active if null or in the future.
    },
    readBy: {
        type: [mongoose.Schema.Types.ObjectId], // Array of student user IDs who marked it as read
        ref: 'Student',
        default: [],
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Announcement', announcementSchema);
