const path = require('path');
const fs = require('fs');
const Student = require('../models/Student');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { parseResume } = require('../utils/resumeParser');
const aiService = require('../services/ai/aiService');
const { logSecurityEvent } = require('../utils/auditLogger');

/**
 * @desc    Analyze student's current uploaded resume PDF
 * @route   POST /api/resume-analysis/analyze
 * @access  Private (Student)
 */
const analyzeResume = async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ message: 'Only students can analyze their resumes' });
        }

        const student = await Student.findById(req.user._id);
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        if (!student.resume) {
            return res.status(400).json({ message: 'Please upload a resume first' });
        }

        // Resolve absolute file path on disk safely
        const relativePath = student.resume.startsWith('/') ? student.resume.substring(1) : student.resume;
        const filePath = path.join(__dirname, '..', relativePath);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'Uploaded resume file not found on the server. Please re-upload your resume.' });
        }

        // Parse PDF to raw text
        const parsed = await parseResume(filePath);
        if (!parsed.rawText || parsed.rawText.trim() === '') {
            return res.status(422).json({ message: 'Could not extract text from the resume. Please ensure it is not a scanned image.' });
        }

        // Call the fallback AI service
        const aiResult = await aiService.analyzeResume(parsed.rawText);

        // Store or update the ResumeAnalysis record
        let analysis = await ResumeAnalysis.findOne({ studentId: req.user._id });
        if (analysis) {
            analysis.overallScore = aiResult.overallScore;
            analysis.formattingScore = aiResult.formattingScore;
            analysis.skillMatchScore = aiResult.skillMatchScore;
            analysis.detectedSkills = aiResult.detectedSkills;
            analysis.strengths = aiResult.strengths;
            analysis.weaknesses = aiResult.weaknesses;
            analysis.ATSImprovementTips = aiResult.ATSImprovementTips;
            analysis.createdAt = Date.now();
            await analysis.save();
        } else {
            analysis = await ResumeAnalysis.create({
                studentId: req.user._id,
                ...aiResult
            });
        }

        // Log security audit event
        await logSecurityEvent({
            eventType: 'RESUME_ANALYSIS',
            req,
            success: true,
            severity: 'LOW',
            metadata: {
                overallScore: aiResult.overallScore
            }
        });

        res.json(analysis);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * @desc    Get the latest cached resume analysis results
 * @route   GET /api/resume-analysis/latest
 * @access  Private (Student)
 */
const getLatestAnalysis = async (req, res) => {
    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({ message: 'Only students can access resume analysis' });
        }

        const analysis = await ResumeAnalysis.findOne({ studentId: req.user._id });
        if (!analysis) {
            return res.status(404).json({ message: 'No resume analysis found. Please run the analysis first.' });
        }

        res.json(analysis);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    analyzeResume,
    getLatestAnalysis
};
