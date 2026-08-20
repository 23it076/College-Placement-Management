const mongoose = require('mongoose');

const securityEventSchema = new mongoose.Schema({
    eventType: {
        type: String,
        required: [true, 'Event type is required'],
        enum: [
            'LOGIN_SUCCESS',
            'LOGIN_FAILURE',
            'LOGOUT',
            'USER_REGISTERED',
            'PASSWORD_CHANGE',
            'ROLE_ACCESS_DENIED',
            'UNAUTHORIZED_ACCESS',
            'ADMIN_ACTION',
            'HR_ACTION',
            'DATA_ACCESS',
            'SECURITY_CONFIGURATION_CHANGE',
            'RESUME_UPLOAD',
            'RESUME_ANALYSIS',
            'RESUME_DOWNLOAD',
            'EXAM_STARTED',
            'EXAM_SUBMITTED',
            'TAB_SWITCH',
            'FULLSCREEN_EXIT',
            'COPY_ATTEMPT',
            'PASTE_ATTEMPT',
            'MULTIPLE_SESSION',
            'CONTEST_STARTED',
            'CONTEST_SUBMITTED',
            'MESSAGE_SENT',
            'BROADCAST_PUBLISHED'
        ],
        index: true,
    },
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        default: null,
    },
    actorEmail: {
        type: String,
        default: '',
    },
    actorRole: {
        type: String,
        enum: ['student', 'admin', 'hr', 'superadmin', 'anonymous'],
        default: 'anonymous',
    },
    targetResource: {
        type: String,
        default: '',
    },
    targetResourceId: {
        type: String,
        default: '',
    },
    ipAddress: {
        type: String,
        default: '',
    },
    userAgent: {
        type: String,
        default: '',
    },
    requestMethod: {
        type: String,
        default: '',
    },
    requestPath: {
        type: String,
        default: '',
    },
    success: {
        type: Boolean,
        default: true,
        index: true,
    },
    severity: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
        default: 'LOW',
        index: true,
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true,
    },
});

module.exports = mongoose.model('SecurityEvent', securityEventSchema);
