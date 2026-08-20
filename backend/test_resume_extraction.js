/**
 * Resume Text Extraction & Secure Upload Test Suite for CH-014
 * Tests:
 * 1. Valid PDF resume upload extracts text and structured fields correctly.
 * 2. Invalid file type (e.g., non-PDF) is rejected with 400 Bad Request.
 * 3. Large files (> 5MB) are rejected with 400 Bad Request.
 * 4. Audit logging writes a RESUME_UPLOAD event correctly.
 * 5. Student skills in database are successfully updated with parsed skills.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_resume_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const app = require('./server');
const Student = require('./models/Student');
const SecurityEvent = require('./models/SecurityEvent');

let studentToken = '';
let studentUser = null;

const tempDir = path.join(__dirname, 'test_temp');
if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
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
    await Student.deleteMany({ email: 'testresume_student@college.edu' });
    await SecurityEvent.deleteMany({ eventType: 'RESUME_UPLOAD' });

    studentUser = await Student.create({
        name: 'Resume Student',
        email: 'testresume_student@college.edu',
        password: 'password123',
        department: 'Information Technology',
        cgpa: 8.2,
        skills: ['HTML', 'CSS'],
        role: 'student'
    });

    studentToken = studentUser.getSignedJwtToken();
}

async function cleanupTestData() {
    // Remove temporary test directory and its files
    if (fs.existsSync(tempDir)) {
        const files = fs.readdirSync(tempDir);
        for (const file of files) {
            try {
                fs.unlinkSync(path.join(tempDir, file));
            } catch (e) {}
        }
        try {
            fs.rmdirSync(tempDir);
        } catch (e) {}
    }
}

async function runResumeTests() {
    console.log('\n==================================================');
    console.log('Running CH-014 Resume Extraction Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: Valid PDF resume upload & structural parsing
    try {
        const validPdfPath = path.join(tempDir, 'valid_resume.pdf');
        createTestPdf(
            validPdfPath,
            'Education: Bachelor of Engineering in IT. Skills: JavaScript, React, Node.js, SQL. Projects: Placement App. Experience: Intern.'
        );

        const res = await request(app)
            .put('/api/students/resume')
            .set('Authorization', `Bearer ${studentToken}`)
            .attach('resume', validPdfPath);

        assert.strictEqual(res.status, 200);
        assert.ok(res.body.parsedResume, 'Parsed resume data missing in response');
        assert.ok(res.body.parsedResume.rawText.includes('Education'), 'Failed to extract text from PDF');
        
        // Assert sections were structured
        assert.ok(res.body.parsedResume.sections, 'Sections missing');
        assert.ok(res.body.parsedResume.sections.education.includes('Bachelor of Engineering'), 'Education section parsing incorrect');
        assert.ok(res.body.parsedResume.sections.skills.includes('JavaScript'), 'Skills section parsing incorrect');
        
        // Assert skills were detected
        const detected = res.body.parsedResume.detectedSkills;
        assert.ok(detected.includes('JavaScript'), 'JavaScript skill not detected');
        assert.ok(detected.includes('React'), 'React skill not detected');
        assert.ok(detected.includes('Node.js'), 'Node.js skill not detected');
        assert.ok(detected.includes('SQL'), 'SQL skill not detected');

        console.log('✅ TEST 1 PASSED: Valid PDF uploaded and parsed successfully.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err);
        failed++;
    }

    // Test 2: Invalid file type rejected with 400
    try {
        const invalidTxtPath = path.join(tempDir, 'invalid_resume.txt');
        fs.writeFileSync(invalidTxtPath, 'This is just a text file, not a PDF resume.');

        const res = await request(app)
            .put('/api/students/resume')
            .set('Authorization', `Bearer ${studentToken}`)
            .attach('resume', invalidTxtPath);

        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.message, 'Only PDFs are allowed');
        console.log('✅ TEST 2 PASSED: Invalid file type rejected with 400.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err);
        failed++;
    }

    // Test 3: Large file (> 5MB) rejected with 400
    try {
        const largePdfPath = path.join(tempDir, 'large_resume.pdf');
        // Generate a file larger than 5MB
        const streamContent = 'A'.repeat(5.2 * 1024 * 1024);
        // We write it with .pdf extension to bypass the extension check and hit the size limit
        fs.writeFileSync(largePdfPath, `%PDF-1.4\n${streamContent}\n%%EOF`);

        const res = await request(app)
            .put('/api/students/resume')
            .set('Authorization', `Bearer ${studentToken}`)
            .attach('resume', largePdfPath);

        assert.strictEqual(res.status, 400);
        assert.ok(res.body.message.includes('limit') || res.body.message.includes('exceeded'), 'Expected file size limit error');
        console.log('✅ TEST 3 PASSED: Large PDF file rejected with 400.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err);
        failed++;
    }

    // Test 4: Audit logging creates RESUME_UPLOAD event
    try {
        const event = await SecurityEvent.findOne({ eventType: 'RESUME_UPLOAD', actorEmail: 'testresume_student@college.edu' });
        assert.ok(event, 'RESUME_UPLOAD audit log not created');
        assert.strictEqual(event.success, true);
        assert.strictEqual(event.actorRole, 'student');
        assert.strictEqual(event.metadata.fileName, 'valid_resume.pdf');
        console.log('✅ TEST 4 PASSED: Audit logger successfully logged the RESUME_UPLOAD event.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err);
        failed++;
    }

    // Test 5: Student skills updated in the database
    try {
        const updatedStudent = await Student.findOne({ email: 'testresume_student@college.edu' });
        assert.ok(updatedStudent.skills.includes('JavaScript'), 'Database student skills not updated with JavaScript');
        assert.ok(updatedStudent.skills.includes('React'), 'Database student skills not updated with React');
        // Initial skills should be preserved
        assert.ok(updatedStudent.skills.includes('HTML'), 'Initial skills were overwritten');
        console.log('✅ TEST 5 PASSED: Database student skills updated successfully.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err);
        failed++;
    }

    await cleanupTestData();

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
    runResumeTests();
}
