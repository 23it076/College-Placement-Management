/**
 * Assessment Report & Excel Export Test Suite for CH-009
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_report_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const Question = require('./models/Question');
const Assessment = require('./models/Assessment');
const AssessmentAttempt = require('./models/AssessmentAttempt');

let adminToken = '';
let studentToken = '';
let assessmentId = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['test_report_student@college.edu', 'test_report_admin@college.edu'] } });
    await Question.deleteMany({ topic: 'Technical' });
    await Assessment.deleteMany({ title: 'Report Test Assessment' });
    await AssessmentAttempt.deleteMany({});

    const studentUser = await Student.create({
        name: 'Report Student',
        email: 'test_report_student@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        role: 'student'
    });

    const adminUser = await Student.create({
        name: 'Report Admin',
        email: 'test_report_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 10,
        role: 'admin'
    });

    studentToken = studentUser.getSignedJwtToken();
    adminToken = adminUser.getSignedJwtToken();

    const q1 = await Question.create({
        questionText: 'Report Q1',
        options: ['A', 'B'],
        correctOptionIndex: 0,
        topic: 'Technical',
        marks: 5,
        createdBy: adminUser._id
    });

    const assessment = await Assessment.create({
        title: 'Report Test Assessment',
        type: 'official_exam',
        questions: [q1._id],
        createdBy: adminUser._id,
        durationMinutes: 30,
        totalMarks: 5,
        passingMarks: 3,
        isPublished: true
    });
    assessmentId = assessment._id.toString();

    await AssessmentAttempt.create({
        studentId: studentUser._id,
        assessmentId: assessment._id,
        status: 'SUBMITTED',
        totalScore: 5,
        securityViolations: 1,
        submitTime: new Date()
    });
}

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-009 Assessment Report & Excel Export Test');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: GET /api/attempts/assessment/:id/report - Student is blocked
    try {
        const res = await request(app)
            .get(`/api/attempts/assessment/${assessmentId}/report`)
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 403);
        console.log('✅ TEST 1 PASSED: Student blocked from viewing assessment report.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: GET /api/attempts/assessment/:id/report - Admin gets report
    try {
        const res = await request(app)
            .get(`/api/attempts/assessment/${assessmentId}/report`)
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.totalCandidates, 1);
        assert.strictEqual(res.body.attempts[0].totalScore, 5);
        console.log('✅ TEST 2 PASSED: Admin successfully fetched assessment candidate report.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: GET /api/attempts/assessment/:id/export - Admin downloads Excel spreadsheet
    try {
        const res = await request(app)
            .get(`/api/attempts/assessment/${assessmentId}/export`)
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res.status, 200);
        assert.ok(res.headers['content-type'].includes('spreadsheetml.sheet'));
        console.log('✅ TEST 3 PASSED: Admin successfully generated and downloaded Excel spreadsheet report.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    console.log('\n--------------------------------------------------');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('--------------------------------------------------\n');

    await mongoose.connection.close();
    process.exit(failed > 0 ? 1 : 0);
}

runTests();
