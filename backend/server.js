const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const connectDB = require('./config/db');
const { authLimiter, apiLimiter } = require('./middleware/rateLimiter');
const { sanitizeNoSQL, jsonSyntaxErrorHandler } = require('./middleware/securityMiddleware');

console.log("Starting server...");

dotenv.config();

// Connect DB only if MONGO_URI is set or in non-test mode
if (process.env.NODE_ENV !== 'test' || process.env.MONGO_URI) {
    connectDB();
}

const app = express();

// Security HTTP Headers
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// CORS Configuration
const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map(url => url.trim())
    : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            callback(new Error('CORS policy violation'));
        }
    },
    credentials: true,
}));

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// JSON Body Parser and Security Middleware
app.use(express.json());
app.use(jsonSyntaxErrorHandler);
app.use(sanitizeNoSQL);

// Serve uploads static directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// General API Rate Limiter
app.use('/api/', apiLimiter);

// Root route
app.get('/', (req, res) => {
    res.send('API is running...');
});

// Load Routes with Auth Rate Limiting on /api/auth
console.log("Loading auth routes with security rate limiting...");
app.use('/api/auth', authLimiter, require('./routes/authRoutes'));

app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/companies', require('./routes/companyRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/security', require('./routes/securityRoutes'));
app.use('/api/questions', require('./routes/questionRoutes'));
app.use('/api/assessments', require('./routes/assessmentRoutes'));
app.use('/api/attempts', require('./routes/attemptRoutes'));
app.use('/api/practice', require('./routes/practiceRoutes'));
app.use('/api/contests', require('./routes/contestRoutes'));
app.use('/api/resume-analysis', require('./routes/resumeAnalysisRoutes'));
app.use('/api/skills', require('./routes/skillGapRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// Centralized Error handler
app.use((err, req, res, next) => {
    console.error('SERVER ERROR:', err);
    let statusCode = err.status || 500;
    if (err.name === 'CastError' || err.name === 'ValidationError') {
        statusCode = 400;
    }
    res.status(statusCode).json({
        message: err.message || 'Internal Server Error',
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
