const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const { logSecurityEvent } = require('../utils/auditLogger');

const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            req.user = await Student.findById(decoded.id).select('-password');

            if (!req.user) {
                logSecurityEvent({
                    eventType: 'UNAUTHORIZED_ACCESS',
                    req,
                    success: false,
                    severity: 'MEDIUM',
                    metadata: { reason: 'User not found for token' }
                });
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }

            next();
        } catch (error) {
            console.error(error);
            logSecurityEvent({
                eventType: 'UNAUTHORIZED_ACCESS',
                req,
                success: false,
                severity: 'MEDIUM',
                metadata: { reason: 'Invalid or expired token' }
            });
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        logSecurityEvent({
            eventType: 'UNAUTHORIZED_ACCESS',
            req,
            success: false,
            severity: 'LOW',
            metadata: { reason: 'No authorization token provided' }
        });
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const admin = (req, res, next) => {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'superadmin')) {
        next();
    } else {
        logSecurityEvent({
            eventType: 'ROLE_ACCESS_DENIED',
            req,
            success: false,
            severity: 'HIGH',
            metadata: { requiredRole: 'admin', userRole: req.user?.role || 'anonymous' }
        });
        return res.status(403).json({ message: 'Not authorized as an admin' });
    }
};

const superadmin = (req, res, next) => {
    if (req.user && req.user.role === 'superadmin') {
        next();
    } else {
        logSecurityEvent({
            eventType: 'ROLE_ACCESS_DENIED',
            req,
            success: false,
            severity: 'HIGH',
            metadata: { requiredRole: 'superadmin', userRole: req.user?.role || 'anonymous' }
        });
        return res.status(403).json({ message: 'Not authorized as a superadmin' });
    }
};

const hr = (req, res, next) => {
    if (req.user && (req.user.role === 'hr' || req.user.role === 'superadmin')) {
        next();
    } else {
        logSecurityEvent({
            eventType: 'ROLE_ACCESS_DENIED',
            req,
            success: false,
            severity: 'HIGH',
            metadata: { requiredRole: 'hr', userRole: req.user?.role || 'anonymous' }
        });
        return res.status(403).json({ message: 'Not authorized as an HR' });
    }
};

const adminOrHr = (req, res, next) => {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'hr' || req.user.role === 'superadmin')) {
        next();
    } else {
        logSecurityEvent({
            eventType: 'ROLE_ACCESS_DENIED',
            req,
            success: false,
            severity: 'HIGH',
            metadata: { requiredRole: 'adminOrHr', userRole: req.user?.role || 'anonymous' }
        });
        return res.status(403).json({ message: 'Not authorized' });
    }
};

module.exports = { protect, admin, superadmin, hr, adminOrHr };
