/**
 * Assessment Management & Scheduling API Test Suite for CH-006
 * Tests Assessment creation, updates, publish rules, eligibility filters,
 * student question sanitization, RBAC controls, and audit logs.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_assessments_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const Question = require('./models/Question');
const Assessment = require('./models/Assessment');
const SecurityEvent = require('./models/SecurityEvent');

let studentToken = '';
let adminToken = '';
let studentUser = null;
let adminUser = null;
let testQuestionId = null;
let eligibleAssessmentId = null;
let ineligibleCgpaAssessmentId = null;
let ineligibleBranchAssessmentId = null;
let unpublishedAssessmentId = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['testa_student@college.edu', 'testa_admin@college.edu'] } });
    await Question.deleteMany({ topic: 'Technical' });
    await Assessment.deleteMany({ title: { $regex: '^Testa ', $options: 'i' } });
    await SecurityEvent.deleteMany({ targetResource: 'Assessment' });

    studentUser = await Student.create({
        name: 'Assessment Student',
        email: 'testa_student@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.0,
        skills: ['React'],
        role: 'student',
        backlogs: 0
    });

    adminUser = await Student.create({
        name: 'Assessment Admin',
        email: 'testa_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 10,
        skills: ['Management'],
        role: 'admin'
    });

    studentToken = studentUser.getSignedJwtToken();
    adminToken = adminUser.getSignedJwtToken();

    // Create a question
    const q1 = await Question.create({
        questionText: 'What is 2 + 2?',
        options: ['3', '4', '5'],
        correctOptionIndex: 1,
        explanation: 'Simple addition: 2+2=4.',
        topic: 'Technical',
        difficulty: 'Easy',
        createdBy: adminUser._id,
        isActive: true
    });
    testQuestionId = q1._id.toString();

    // 1. Create Eligible published assessment (minCgpa: 7.5, branch: CS, backlogs: 0)
    const a1 = await Assessment.create({
        title: 'Testa Eligible Assessment',
        description: 'Eligible for student',
        type: 'official_exam',
        questions: [q1._id],
        createdBy: adminUser._id,
        durationMinutes: 45,
        totalMarks: 10,
        passingMarks: 4,
        eligibility: {
            branches: ['Computer Science'],
            minCgpa: 7.5,
            maxBacklogs: 0
        },
        isPublished: true
    });
    eligibleAssessmentId = a1._id.toString();

    // 2. Create Ineligible published assessment (CGPA too high - minCgpa: 8.5)
    const a2 = await Assessment.create({
        title: 'Testa High CGPA Assessment',
        description: 'Student not eligible due to CGPA',
        type: 'official_exam',
        questions: [q1._id],
        createdBy: adminUser._id,
        durationMinutes: 45,
        totalMarks: 10,
        passingMarks: 4,
        eligibility: {
            branches: ['Computer Science'],
            minCgpa: 8.5,
            maxBacklogs: 0
        },
        isPublished: true
    });
    ineligibleCgpaAssessmentId = a2._id.toString();

    // 3. Create Ineligible published assessment (Branch mismatch - branches: IT)
    const a3 = await Assessment.create({
        title: 'Testa IT Assessment',
        description: 'Student not eligible due to branch',
        type: 'official_exam',
        questions: [q1._id],
        createdBy: adminUser._id,
        durationMinutes: 45,
        totalMarks: 10,
        passingMarks: 4,
        eligibility: {
            branches: ['Information Technology'],
            minCgpa: 7.0,
            maxBacklogs: 0
        },
        isPublished: true
    });
    ineligibleBranchAssessmentId = a3._id.toString();

    // 4. Create Unpublished assessment
    const a4 = await Assessment.create({
        title: 'Testa Unpublished Assessment',
        description: 'Unpublished assessment',
        type: 'official_exam',
        questions: [q1._id],
        createdBy: adminUser._id,
        durationMinutes: 45,
        totalMarks: 10,
        passingMarks: 4,
        eligibility: {
            branches: ['Computer Science'],
            minCgpa: 7.0,
            maxBacklogs: 0
        },
        isPublished: false
    });
    unpublishedAssessmentId = a4._id.toString();
}

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-006 Assessment Management API Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: POST /api/assessments - Student is blocked
    try {
        const res = await request(app)
            .post('/api/assessments')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({
                title: 'Testa Blocked Assessment',
                durationMinutes: 30
            });

        assert.strictEqual(res.status, 403);
        const event = await SecurityEvent.findOne({ eventType: 'ROLE_ACCESS_DENIED', requestPath: '/api/assessments', requestMethod: 'POST' });
        assert.ok(event, 'ROLE_ACCESS_DENIED audit log not created');
        console.log('✅ TEST 1 PASSED: Student blocked from creating an assessment and ROLE_ACCESS_DENIED logged.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: POST /api/assessments - Admin can create assessment
    try {
        const res = await request(app)
            .post('/api/assessments')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Testa New Admin Assessment',
                description: 'Midterm exams',
                type: 'official_exam',
                questions: [testQuestionId],
                durationMinutes: 60,
                totalMarks: 50,
                passingMarks: 20
            });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.title, 'Testa New Admin Assessment');

        const event = await SecurityEvent.findOne({ eventType: 'ADMIN_ACTION', targetResourceId: res.body._id });
        assert.ok(event, 'ADMIN_ACTION audit log not created');
        console.log('✅ TEST 2 PASSED: Admin successfully created assessment and audit log verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: GET /api/assessments - Admin sees all, Student sees only eligible and published
    try {
        // Admin view
        const resAdmin = await request(app)
            .get('/api/assessments')
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resAdmin.status, 200);
        assert.ok(resAdmin.body.data.length >= 4);

        // Student view
        const resStudent = await request(app)
            .get('/api/assessments')
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resStudent.status, 200);

        // Student should not see the unpublished assessment
        const unpublished = resStudent.body.data.find(a => a._id === unpublishedAssessmentId);
        assert.strictEqual(unpublished, undefined, 'Student could see unpublished assessment');

        // Student should not see ineligible branch assessment
        const ineligibleBranch = resStudent.body.data.find(a => a._id === ineligibleBranchAssessmentId);
        assert.strictEqual(ineligibleBranch, undefined, 'Student could see branch-ineligible assessment');

        // Student should not see ineligible CGPA assessment
        const ineligibleCgpa = resStudent.body.data.find(a => a._id === ineligibleCgpaAssessmentId);
        assert.strictEqual(ineligibleCgpa, undefined, 'Student could see CGPA-ineligible assessment');

        // Student should see eligible assessment
        const eligible = resStudent.body.data.find(a => a._id === eligibleAssessmentId);
        assert.ok(eligible, 'Student could not see eligible assessment');

        console.log('✅ TEST 3 PASSED: Eligibility and publication filters verified for both Admin and Student roles.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: GET /api/assessments/:id - Student sanitization and eligibility rules
    try {
        // Student fetches eligible assessment: questions should be sanitized
        const resEligible = await request(app)
            .get(`/api/assessments/${eligibleAssessmentId}`)
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resEligible.status, 200);
        assert.ok(resEligible.body.questions.length > 0);
        assert.strictEqual(resEligible.body.questions[0].correctOptionIndex, undefined, 'Exposed correctOptionIndex to student');
        assert.strictEqual(resEligible.body.questions[0].explanation, undefined, 'Exposed explanation to student');

        // Student fetches ineligible assessment: returns 403 Forbidden
        const resIneligible = await request(app)
            .get(`/api/assessments/${ineligibleCgpaAssessmentId}`)
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resIneligible.status, 403);

        // Admin fetches: unsanitized questions returned
        const resAdmin = await request(app)
            .get(`/api/assessments/${eligibleAssessmentId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resAdmin.status, 200);
        assert.strictEqual(resAdmin.body.questions[0].correctOptionIndex, 1);
        assert.strictEqual(resAdmin.body.questions[0].explanation, 'Simple addition: 2+2=4.');

        console.log('✅ TEST 4 PASSED: Student question sanitization and eligibility access checks on getById verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    // Test 5: PUT /api/assessments/:id - Admin updates, Student is blocked
    try {
        // Student blocked
        const resStudent = await request(app)
            .put(`/api/assessments/${eligibleAssessmentId}`)
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ title: 'Hacked Title' });
        assert.strictEqual(resStudent.status, 403);

        // Admin updates
        const resAdmin = await request(app)
            .put(`/api/assessments/${eligibleAssessmentId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ title: 'Testa Updated Title' });
        assert.strictEqual(resAdmin.status, 200);
        assert.strictEqual(resAdmin.body.title, 'Testa Updated Title');

        const updated = await Assessment.findById(eligibleAssessmentId);
        assert.strictEqual(updated.title, 'Testa Updated Title');
        console.log('✅ TEST 5 PASSED: Assessment update routing and RBAC authorization verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err.message);
        failed++;
    }

    // Test 6: POST /api/assessments/:id/publish - Validation on publish (empty questions blocked)
    try {
        // Create an assessment with no questions
        const emptyAssessment = await Assessment.create({
            title: 'Testa Empty Assessment',
            createdBy: adminUser._id,
            durationMinutes: 30,
            questions: []
        });

        // Try to publish - should fail with 400 Bad Request
        const resPublishEmpty = await request(app)
            .post(`/api/assessments/${emptyAssessment._id}/publish`)
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resPublishEmpty.status, 400);
        assert.strictEqual(resPublishEmpty.body.message, 'Cannot publish assessment with no questions attached');

        // Publish assessment with questions - should succeed with 200
        const resPublishSuccess = await request(app)
            .post(`/api/assessments/${unpublishedAssessmentId}/publish`)
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resPublishSuccess.status, 200);
        assert.strictEqual(resPublishSuccess.body.isPublished, true);

        const event = await SecurityEvent.findOne({ eventType: 'ADMIN_ACTION', targetResourceId: unpublishedAssessmentId, metadata: { action: 'PUBLISH_ASSESSMENT' } });
        assert.ok(event, 'Publish audit event not logged');

        console.log('✅ TEST 6 PASSED: Publish criteria validations and audit logs verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 6 FAILED:', err.message);
        failed++;
    }

    console.log('\n--------------------------------------------------');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('--------------------------------------------------\n');

    await mongoose.connection.close();

    if (failed > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

runTests();
