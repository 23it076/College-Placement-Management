const SecurityEvent = require('../models/SecurityEvent');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Get Security Audit Logs with filtering and pagination
// @route   GET /api/security/logs
// @access  Private (Admin / Superadmin)
const getSecurityLogs = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const skip = (page - 1) * limit;

        const query = {};

        if (req.query.eventType) {
            query.eventType = req.query.eventType;
        }

        if (req.query.severity) {
            query.severity = req.query.severity;
        }

        if (req.query.actorRole) {
            query.actorRole = req.query.actorRole;
        }

        if (req.query.success !== undefined) {
            query.success = req.query.success === 'true';
        }

        if (req.query.startDate || req.query.endDate) {
            query.timestamp = {};
            if (req.query.startDate) {
                query.timestamp.$gte = new Date(req.query.startDate);
            }
            if (req.query.endDate) {
                query.timestamp.$lte = new Date(req.query.endDate);
            }
        }

        const total = await SecurityEvent.countDocuments(query);
        const logs = await SecurityEvent.find(query)
            .sort({ timestamp: -1 })
            .skip(skip)
            .limit(limit)
            .populate('actor', 'name email role department');

        // Log administrative audit log access
        logSecurityEvent({
            eventType: 'ADMIN_ACTION',
            req,
            targetResource: 'SecurityEvent',
            severity: 'LOW',
            metadata: { action: 'VIEW_SECURITY_LOGS', filterCount: Object.keys(query).length }
        });

        res.json({
            success: true,
            count: logs.length,
            total,
            page,
            pages: Math.ceil(total / limit) || 1,
            data: logs,
        });
    } catch (error) {
        console.error('Get Security Logs Error:', error);
        res.status(500).json({ message: 'Server error retrieving security logs' });
    }
};

// @desc    Log a security event from client (e.g. TAB_SWITCH, FULLSCREEN_EXIT, COPY_ATTEMPT)
// @route   POST /api/security/logs
// @access  Private
const createSecurityEvent = async (req, res) => {
    try {
        const { eventType, severity = 'MEDIUM', metadata = {} } = req.body;
        const validClientEvents = [
            'TAB_SWITCH',
            'FULLSCREEN_EXIT',
            'COPY_ATTEMPT',
            'PASTE_ATTEMPT',
            'MULTIPLE_SESSION',
        ];

        if (!eventType || !validClientEvents.includes(eventType)) {
            return res.status(400).json({ message: 'Invalid client security event type' });
        }

        await logSecurityEvent({
            eventType,
            req,
            actor: req.user,
            actorRole: req.user.role,
            severity,
            metadata,
        });

        res.status(201).json({ success: true, message: 'Security event recorded' });
    } catch (error) {
        console.error('Record Security Event Error:', error);
        res.status(500).json({ message: 'Server error recording security event' });
    }
};

module.exports = { getSecurityLogs, createSecurityEvent };

