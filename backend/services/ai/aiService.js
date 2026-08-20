const freeProvider = require('./providers/freeProvider');
const mockProvider = require('./providers/mockProvider');

/**
 * Anonymizes raw text by replacing emails and phone numbers with placeholders.
 * @param {string} text - Raw text.
 * @returns {string} Anonymized text.
 */
const anonymizeText = (text) => {
    if (!text) return '';

    // Regex for standard email matching
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

    // Regex for standard phone numbers (supporting international, dashes, spaces)
    const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

    return text
        .replace(emailRegex, '[REDACTED EMAIL]')
        .replace(phoneRegex, '[REDACTED PHONE]');
};

/**
 * Main Orchestrated ATS Analysis function.
 * Attempts Gemini API first, then falls back to local Mock Provider.
 * @param {string} resumeText - Raw resume text.
 * @returns {Promise<Object>} Structured ATS feedback.
 */
const analyzeResume = async (resumeText) => {
    const cleanText = anonymizeText(resumeText);

    try {
        if (!process.env.GEMINI_API_KEY) {
            console.log('Zero-Budget AI Abstraction: GEMINI_API_KEY is not defined. Falling back to Mock Heuristics Provider.');
            return await mockProvider.analyzeResume(cleanText);
        }

        console.log('Zero-Budget AI Abstraction: Attempting primary Gemini Free API Provider...');
        return await freeProvider.analyzeResume(cleanText);

    } catch (err) {
        console.error('Zero-Budget AI Abstraction: Primary Free API failed. Error:', err.message);
        console.log('Zero-Budget AI Abstraction: Routing request to Fallback Mock Heuristics Provider.');
        return await mockProvider.analyzeResume(cleanText);
    }
};

module.exports = {
    anonymizeText,
    analyzeResume
};
