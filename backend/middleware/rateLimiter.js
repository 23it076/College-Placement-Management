const rateLimit = require('express-rate-limit');

// Rate limiter for sensitive authentication endpoints (Login, Signup, Change Password)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 5 : 15, // Strict limit: 15 attempts per 15 min (5 during test mode)
    message: {
        message: 'Too many authentication attempts from this IP, please try again after 15 minutes',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// General API rate limiter for overall application traffic
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 1000 : 500, // 500 requests per 15 minutes
    message: {
        message: 'Too many requests from this IP, please try again later',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = { authLimiter, apiLimiter };
