/**
 * Question Bank API & Category Management Test Suite for CH-005
 * Tests Question CRUD, bulk import, categorization, difficulty filtering,
 * RBAC authorization, audit event logging, and student sanitization.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_questions_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const Question = require('./models/Question');
const SecurityEvent = require('./models/SecurityEvent');

let studentToken = '';
let adminToken = '';
let studentUser = null;
let adminUser = null;
let testQuestionId = null;
let inactiveQuestionId = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['testq_student@college.edu', 'testq_admin@college.edu'] } });
    await Question.deleteMany({ topic: { $in: ['Aptitude', 'Logical Reasoning', 'Technical'] } });
    await SecurityEvent.deleteMany({ targetResource: 'Question' });

    studentUser = await Student.create({
        name: 'Question Student',
        email: 'testq_student@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        skills: ['React'],
        role: 'student'
    });

    adminUser = await Student.create({
        name: 'Question Admin',
        email: 'testq_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 10,
        skills: ['Management'],
        role: 'admin'
    });

    studentToken = studentUser.getSignedJwtToken();
    adminToken = adminUser.getSignedJwtToken();

    // Create a default question to work with
    const q1 = await Question.create({
        questionText: 'What is 5 + 5?',
        options: ['8', '10', '12', '15'],
        correctOptionIndex: 1,
        explanation: 'Simple arithmetic: 5 + 5 equals 10.',
        topic: 'Aptitude',
        difficulty: 'Easy',
        createdBy: adminUser._id,
        isActive: true
    });
    testQuestionId = q1._id.toString();

    // Create an inactive question
    const q2 = await Question.create({
        questionText: 'What is 10 + 10?',
        options: ['10', '20', '30'],
        correctOptionIndex: 1,
        explanation: '10 + 10 = 20',
        topic: 'Aptitude',
        difficulty: 'Medium',
        createdBy: adminUser._id,
        isActive: false
    });
    inactiveQuestionId = q2._id.toString();
}

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-005 Question Bank API Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: POST /api/questions - Student is blocked
    try {
        const res = await request(app)
            .post('/api/questions')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({
                questionText: 'Is this allowed?',
                options: ['Yes', 'No'],
                correctOptionIndex: 1,
                topic: 'Technical',
                difficulty: 'Easy'
            });

        assert.strictEqual(res.status, 403);
        const event = await SecurityEvent.findOne({ eventType: 'ROLE_ACCESS_DENIED', requestPath: '/api/questions', requestMethod: 'POST' });
        assert.ok(event, 'ROLE_ACCESS_DENIED audit log not created');
        console.log('✅ TEST 1 PASSED: Student blocked from creating a question and ROLE_ACCESS_DENIED logged.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: POST /api/questions - Admin can create a question
    try {
        const res = await request(app)
            .post('/api/questions')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                questionText: 'What is the speed of light?',
                options: ['300,000 km/s', '150,000 km/s', '500,000 km/s'],
                correctOptionIndex: 0,
                explanation: 'Speed of light is approximately 300,000 km/s.',
                topic: 'Technical',
                difficulty: 'Hard'
            });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.questionText, 'What is the speed of light?');
        assert.strictEqual(res.body.correctOptionIndex, 0);

        const event = await SecurityEvent.findOne({ eventType: 'ADMIN_ACTION', targetResourceId: res.body._id });
        assert.ok(event, 'ADMIN_ACTION audit log not created');
        console.log('✅ TEST 2 PASSED: Admin successfully created a question and audit log verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: GET /api/questions - Admin gets unsanitized list
    try {
        const res = await request(app)
            .get('/api/questions')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res.status, 200);
        assert.ok(res.body.data.length >= 2);
        
        // Find our test question and check answer and explanation are present
        const testQ = res.body.data.find(q => q._id === testQuestionId);
        assert.strictEqual(testQ.correctOptionIndex, 1);
        assert.strictEqual(testQ.explanation, 'Simple arithmetic: 5 + 5 equals 10.');
        console.log('✅ TEST 3 PASSED: Admin successfully fetched full details of questions.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: GET /api/questions - Student gets sanitized list (answers hidden)
    try {
        const res = await request(app)
            .get('/api/questions')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 200);
        
        // Inactive question should not be in student results
        const inactiveQ = res.body.data.find(q => q._id === inactiveQuestionId);
        assert.strictEqual(inactiveQ, undefined, 'Inactive question returned to student');

        // Check test question is present but sanitized
        const testQ = res.body.data.find(q => q._id === testQuestionId);
        assert.ok(testQ, 'Active question missing from student list');
        assert.strictEqual(testQ.correctOptionIndex, undefined, 'Student could see correctOptionIndex');
        assert.strictEqual(testQ.explanation, undefined, 'Student could see explanation');
        console.log('✅ TEST 4 PASSED: Student successfully fetched sanitized questions list (answers hidden, inactive hidden).');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    // Test 5: GET /api/questions/:id - Admin vs Student sanitization
    try {
        // Admin
        const resAdmin = await request(app)
            .get(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resAdmin.status, 200);
        assert.strictEqual(resAdmin.body.correctOptionIndex, 1);

        // Student
        const resStudent = await request(app)
            .get(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resStudent.status, 200);
        assert.strictEqual(resStudent.body.correctOptionIndex, undefined);
        assert.strictEqual(resStudent.body.explanation, undefined);

        // Student fetching inactive question should get 404
        const resInactiveStudent = await request(app)
            .get(`/api/questions/${inactiveQuestionId}`)
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resInactiveStudent.status, 404);

        console.log('✅ TEST 5 PASSED: Individual question retrieval sanitization and access restrictions verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err.message);
        failed++;
    }

    // Test 6: PUT /api/questions/:id - Admin updates, Student is blocked
    try {
        // Student blocked
        const resStudent = await request(app)
            .put(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ questionText: 'Hacked Text' });
        assert.strictEqual(resStudent.status, 403);

        // Admin updates
        const resAdmin = await request(app)
            .put(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ questionText: 'Updated Text 5 + 5?' });
        assert.strictEqual(resAdmin.status, 200);
        assert.strictEqual(resAdmin.body.questionText, 'Updated Text 5 + 5?');

        const updatedQ = await Question.findById(testQuestionId);
        assert.strictEqual(updatedQ.questionText, 'Updated Text 5 + 5?');
        console.log('✅ TEST 6 PASSED: Question updates and RBAC guards verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 6 FAILED:', err.message);
        failed++;
    }

    // Test 7: POST /api/questions/bulk - Bulk import by Admin
    try {
        const res = await request(app)
            .post('/api/questions/bulk')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                questions: [
                    {
                        questionText: 'What is 1 + 1?',
                        options: ['1', '2', '3'],
                        correctOptionIndex: 1,
                        topic: 'Logical Reasoning',
                        difficulty: 'Easy'
                    },
                    {
                        questionText: 'What is 2 * 2?',
                        options: ['2', '4', '6'],
                        correctOptionIndex: 1,
                        topic: 'Logical Reasoning',
                        difficulty: 'Easy'
                    }
                ]
            });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.createdCount, 2);
        
        const count = await Question.countDocuments({ topic: 'Logical Reasoning' });
        assert.strictEqual(count, 2);
        console.log('✅ TEST 7 PASSED: Bulk question creation and validations verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 7 FAILED:', err.message);
        failed++;
    }

    // Test 8: DELETE /api/questions/:id - Admin deletes, Student blocked
    try {
        // Student blocked
        const resStudent = await request(app)
            .delete(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resStudent.status, 403);

        // Admin deletes
        const resAdmin = await request(app)
            .delete(`/api/questions/${testQuestionId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        assert.strictEqual(resAdmin.status, 200);

        const deletedQ = await Question.findById(testQuestionId);
        assert.strictEqual(deletedQ, null);
        console.log('✅ TEST 8 PASSED: Question deletion and RBAC protection verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 8 FAILED:', err.message);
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
