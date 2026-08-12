/**
 * Security Middleware Layer for CampusHire AI
 * Provides NoSQL query injection sanitization and malformed JSON payload handling.
 */

// Recursive helper function to sanitize keys starting with '$'
const sanitizeObject = (obj) => {
    if (obj && typeof obj === 'object') {
        if (Array.isArray(obj)) {
            obj.forEach(item => sanitizeObject(item));
        } else {
            Object.keys(obj).forEach(key => {
                if (key.startsWith('$')) {
                    delete obj[key];
                } else {
                    sanitizeObject(obj[key]);
                }
            });
        }
    }
    return obj;
};

// NoSQL Injection Prevention Middleware
const sanitizeNoSQL = (req, res, next) => {
    if (req.body) sanitizeObject(req.body);
    if (req.query) sanitizeObject(req.query);
    if (req.params) sanitizeObject(req.params);
    next();
};

// Middleware to handle JSON parsing syntax errors gracefully
const jsonSyntaxErrorHandler = (err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ message: 'Malformed JSON payload provided' });
    }
    next(err);
};

module.exports = { sanitizeNoSQL, jsonSyntaxErrorHandler };
