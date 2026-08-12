const SecurityEvent = require('../models/SecurityEvent');

/**
 * Reusable Audit Logger for CampusHire AI
 * Safely persists security events to MongoDB without breaking core business flows on failure.
 */
const logSecurityEvent = async ({
    eventType,
    req = null,
    actor = null,
    actorEmail = '',
    actorRole = 'anonymous',
    targetResource = '',
    targetResourceId = '',
    success = true,
    severity = 'LOW',
    metadata = {}
}) => {
    try {
        const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip || '') : '';
        const userAgent = req ? (req.headers['user-agent'] || '') : '';
        const requestMethod = req ? req.method : '';
        const requestPath = req ? (req.originalUrl || req.url || '') : '';

        const user = req?.user || actor;
        const finalActorId = user?._id || user?.id || null;
        const finalActorRole = user?.role || actorRole || 'anonymous';
        const finalActorEmail = user?.email || actorEmail || '';

        // Strip any sensitive credentials or secret keys from metadata
        const sanitizedMetadata = { ...metadata };
        delete sanitizedMetadata.password;
        delete sanitizedMetadata.newPassword;
        delete sanitizedMetadata.token;
        delete sanitizedMetadata.authorization;
        delete sanitizedMetadata.secret;

        await SecurityEvent.create({
            eventType,
            actor: finalActorId,
            actorEmail: finalActorEmail,
            actorRole: finalActorRole,
            targetResource,
            targetResourceId,
            ipAddress,
            userAgent,
            requestMethod,
            requestPath,
            success,
            severity,
            metadata: sanitizedMetadata
        });
    } catch (err) {
        // Fail-safe design: Audit record failure does NOT interrupt normal application execution
        console.error('Audit Logger Error (Non-fatal):', err.message);
    }
};

module.exports = {
    logSecurityEvent,
    log: logSecurityEvent
};
