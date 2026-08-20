/**
 * AI Resume Analysis Abstraction & Pipeline Test Suite for CH-015
 * Tests:
 * 1. PII Redaction/Anonymization strips email and phone correctly.
 * 2. Mock Heuristics Provider computes scores and lists dynamically based on sections.
 * 3. POST /api/resume-analysis/analyze endpoint:
 *    - Rejects if student has not uploaded a resume.
 *    - Succeeds if student has uploaded a resume, parses, saves in database, and returns schema-validated JSON.
 *    - Restricts analysis request to student roles only.
 * 4. GET /api/resume-analysis/latest endpoint returns the latest cached result.
 * 5. Security audit logging logs RESUME_ANALYSIS event.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_analysis_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const app = require('./server');
const Student = require('./models/Student');
const ResumeAnalysis = require('./models/ResumeAnalysis');
const SecurityEvent = require('./models/SecurityEvent');
const aiService = require('./services/ai/aiService');
const mockProvider = require('./services/ai/providers/mockProvider');

let studentToken = '';
let adminToken = '';
let studentUser = null;
let adminUser = null;

const uploadDir = path.join(__dirname, 'uploads/resumes');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Helper to write a valid minimal PDF with specific text contents
function createTestPdf(filePath, text) {
    const streamContent = `BT /F1 3 Tf 72 712 Td (${text}) Tj ET`;
    
    const obj1 = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
    const obj2 = `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`;
    const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
    const obj4 = `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;
    const obj5 = `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`;
    
    const header = `%PDF-1.4\n`;
    const offset1 = header.length;
    const offset2 = offset1 + obj1.length;
    const offset3 = offset2 + obj2.length;
    const offset4 = offset3 + obj3.length;
    const offset5 = offset4 + obj4.length;
    const xrefOffset = offset5 + obj5.length;
    
    const pad = (num, size) => ('0000000000' + num).slice(-size);
    
    const xref = `xref\n0 6\n` +
                 `0000000000 65535 f\n` +
                 `${pad(offset1, 10)} 00000 n\n` +
                 `${pad(offset2, 10)} 00000 n\n` +
                 `${pad(offset3, 10)} 00000 n\n` +
                 `${pad(offset4, 10)} 00000 n\n` +
                 `${pad(offset5, 10)} 00000 n\n`;
                 
    const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    
    const pdfContent = header + obj1 + obj2 + obj3 + obj4 + obj5 + xref + trailer;
    fs.writeFileSync(filePath, pdfContent, 'binary');
}

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['testanalysis_student@college.edu', 'testanalysis_admin@college.edu'] } });
    await ResumeAnalysis.deleteMany({});
    await SecurityEvent.deleteMany({ eventType: 'RESUME_ANALYSIS' });

    studentUser = await Student.create({
        name: 'Analysis Student',
        email: 'testanalysis_student@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        skills: ['HTML'],
        role: 'student'
    });

    adminUser = await Student.create({
        name: 'Analysis Admin',
        email: 'testanalysis_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 9.9,
        skills: ['Management'],
        role: 'admin'
    });

    studentToken = studentUser.getSignedJwtToken();
    adminToken = adminUser.getSignedJwtToken();
}

async function runAnalysisTests() {
    console.log('\n==================================================');
    console.log('Running CH-015 AI Resume Analysis Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: PII Redaction/Anonymization
    try {
        const rawText = 'My email is john.doe@email.com and my phone number is +91 9999988888. Call me!';
        const anonymized = aiService.anonymizeText(rawText);
        assert.ok(!anonymized.includes('john.doe@email.com'), 'Email PII not redacted');
        assert.ok(!anonymized.includes('9999988888'), 'Phone number PII not redacted');
        assert.ok(anonymized.includes('[REDACTED EMAIL]'), 'Email replacement placeholder missing');
        assert.ok(anonymized.includes('[REDACTED PHONE]'), 'Phone replacement placeholder missing');
        console.log('✅ TEST 1 PASSED: PII Redaction successfully stripped email and phone details.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err);
        failed++;
    }

    // Test 2: Mock Heuristics Provider Grading Rules
    try {
        // Resume with missing experience and projects sections
        const poorResumeText = 'Education: Graduated from High School. Skills: HTML.';
        const result = await mockProvider.analyzeResume(poorResumeText);
        
        assert.ok(result.formattingScore < 80, 'Formatting score should be low for missing sections');
        assert.ok(result.skillMatchScore < 50, 'Skill match score should be low for few skills');
        assert.ok(result.weaknesses.some(w => w.includes('experience') || w.includes('projects')), 'Weaknesses should report missing sections');
        
        // Resume with all sections and multiple skills
        const richResumeText = `
Education:
Bachelor of Science in Computer Science and Engineering
University of Technology, CGPA: 9.2, Year: 2022-2026.

Skills:
JavaScript, React, Node.js, HTML, CSS, SQL, Git, GitHub, Docker.

Projects:
Placement App - Developed a complete placement management portal for college students.
Aptitude Test Platform - Built a highly secure aptitude exam dashboard with browser monitoring.

Experience:
Software Engineering Intern at Google. Worked on Google Cloud platforms and APIs.
Developed and optimized backend server pipelines using Node.js and Express.
`;
        const goodResult = await mockProvider.analyzeResume(richResumeText);
        
        assert.strictEqual(goodResult.formattingScore, 100, 'Formatting score should be 100 for all sections present');
        assert.ok(goodResult.skillMatchScore > 80, 'Skill match score should be high for multiple skills');
        assert.ok(goodResult.strengths.some(s => s.includes('experience')), 'Strengths should reflect rich content');
        
        console.log('✅ TEST 2 PASSED: Heuristic grading correctly scores resumes based on content richness.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err);
        failed++;
    }

    // Test 3: POST /api/resume-analysis/analyze (Rejects when no resume uploaded)
    try {
        const res = await request(app)
            .post('/api/resume-analysis/analyze')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.message, 'Please upload a resume first');
        console.log('✅ TEST 3 PASSED: Analyze request rejected when no resume is uploaded.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err);
        failed++;
    }

    // Test 4: POST /api/resume-analysis/analyze (Succeeds with uploaded resume, parses and saves)
    let testPdfFile = '';
    try {
        testPdfFile = path.join(uploadDir, `${studentUser._id}-test-resume.pdf`);
        createTestPdf(
            testPdfFile,
            'Education: Bachelor of Science in CSE from State University. Skills: JavaScript, React, Node.js, HTML, CSS, SQL. Projects: Built a comprehensive placement system. Experience: Worked as a full stack intern at tech company.'
        );

        // Update student record with the resume path
        studentUser.resume = `/uploads/resumes/${studentUser._id}-test-resume.pdf`;
        await studentUser.save();

        const res = await request(app)
            .post('/api/resume-analysis/analyze')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.studentId, studentUser._id.toString());
        assert.ok(res.body.overallScore > 50, 'Overall score was not computed correctly');
        assert.ok(res.body.detectedSkills.includes('React'), 'Skills list not parsed in database record');
        assert.ok(Array.isArray(res.body.strengths), 'Strengths should be an array');
        assert.ok(Array.isArray(res.body.weaknesses), 'Weaknesses should be an array');
        assert.ok(Array.isArray(res.body.ATSImprovementTips), 'Tips should be an array');

        // Check it was saved in MongoDB ResumeAnalysis collection
        const dbAnalysis = await ResumeAnalysis.findOne({ studentId: studentUser._id });
        assert.ok(dbAnalysis, 'Analysis record not saved to database');
        assert.strictEqual(dbAnalysis.overallScore, res.body.overallScore);

        console.log('✅ TEST 4 PASSED: Successful resume analysis extracted, parsed, saved, and returned.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err);
        failed++;
    }

    // Test 5: Role protection (Forbidden for non-students)
    try {
        const res = await request(app)
            .post('/api/resume-analysis/analyze')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.message, 'Only students can analyze their resumes');
        console.log('✅ TEST 5 PASSED: Access forbidden for non-student roles.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err);
        failed++;
    }

    // Test 6: GET /api/resume-analysis/latest
    try {
        const res = await request(app)
            .get('/api/resume-analysis/latest')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.studentId, studentUser._id.toString());
        assert.ok(res.body.overallScore > 0);
        console.log('✅ TEST 6 PASSED: Successfully retrieved latest cached resume analysis.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 6 FAILED:', err);
        failed++;
    }

    // Test 7: Security Audit Event Logged
    try {
        const event = await SecurityEvent.findOne({ eventType: 'RESUME_ANALYSIS', actorEmail: 'testanalysis_student@college.edu' });
        assert.ok(event, 'RESUME_ANALYSIS security event log not found');
        assert.strictEqual(event.success, true);
        assert.strictEqual(event.actorRole, 'student');
        assert.ok(event.metadata.overallScore > 0);
        console.log('✅ TEST 7 PASSED: Audit logger successfully recorded the RESUME_ANALYSIS event.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 7 FAILED:', err);
        failed++;
    }

    // Cleanup file
    if (testPdfFile && fs.existsSync(testPdfFile)) {
        try {
            fs.unlinkSync(testPdfFile);
        } catch (e) {}
    }

    console.log('\n==================================================');
    console.log(`Summary: ${passed} passed, ${failed} failed`);
    console.log('==================================================\n');

    if (failed > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

if (require.main === module) {
    runAnalysisTests();
}
