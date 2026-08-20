/**
 * Aptitude Practice API & Attempt Tracker Test Suite for CH-010
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_practice_jwt_secret_key_999';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const Question = require('./models/Question');
const PracticeAttempt = require('./models/PracticeAttempt');
const AssessmentAttempt = require('./models/AssessmentAttempt');

let studentToken = '';
let studentId = null;
let q1Id = null;
let q2Id = null;
let q3Id = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['practice_student@college.edu', 'practice_admin@college.edu'] } });
    await Question.deleteMany({ questionText: { $regex: /^Practice Test Q/ } });
    await PracticeAttempt.deleteMany({});
    await AssessmentAttempt.deleteMany({});

    const studentUser = await Student.create({
        name: 'Practice Candidate',
        email: 'practice_student@college.edu',
        password: 'password123',
        department: 'Information Technology',
        cgpa: 8.8,
        role: 'student'
    });

    studentId = studentUser._id.toString();
    studentToken = studentUser.getSignedJwtToken();

    const adminUser = await Student.create({
        name: 'Admin User',
        email: 'practice_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 10.0,
        role: 'admin'
    });

    const q1 = await Question.create({
        questionText: 'Practice Test Q1 - Aptitude Easy',
        options: ['10', '20', '30', '40'],
        correctOptionIndex: 1,
        explanation: 'Step 1: 10 + 10 = 20. Correct option is B.',
        topic: 'Aptitude',
        difficulty: 'Easy',
        marks: 1,
        createdBy: adminUser._id
    });

    const q2 = await Question.create({
        questionText: 'Practice Test Q2 - Aptitude Medium',
        options: ['Red', 'Green', 'Blue'],
        correctOptionIndex: 0,
        explanation: 'Red is the wavelength peak. Step-by-step logic.',
        topic: 'Aptitude',
        difficulty: 'Medium',
        marks: 1,
        createdBy: adminUser._id
    });

    const q3 = await Question.create({
        questionText: 'Practice Test Q3 - Logical Hard',
        options: ['True', 'False'],
        correctOptionIndex: 1,
        explanation: 'False because premise A invalidates proposition B.',
        topic: 'Logical Reasoning',
        difficulty: 'Hard',
        marks: 2,
        createdBy: adminUser._id
    });

    q1Id = q1._id.toString();
    q2Id = q2._id.toString();
    q3Id = q3._id.toString();
}

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-010 Aptitude Practice Backend API Tests');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: GET /api/practice/questions - Filter by topic and difficulty
    try {
        const res = await request(app)
            .get('/api/practice/questions?topic=Aptitude&difficulty=Easy')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.body.questions));
        assert.strictEqual(res.body.questions.length, 1);
        assert.strictEqual(res.body.questions[0].questionText, 'Practice Test Q1 - Aptitude Easy');
        // Ensure answer and explanation are sanitized from initial question load
        assert.strictEqual(res.body.questions[0].correctOptionIndex, undefined);
        assert.strictEqual(res.body.questions[0].explanation, undefined);

        console.log('✅ TEST 1 PASSED: Fetch practice questions filtered by topic and difficulty with sanitized solutions.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: POST /api/practice/submit - Submit answers & get immediate step-by-step explanations
    try {
        const res = await request(app)
            .post('/api/practice/submit')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({
                topic: 'Aptitude',
                difficulty: 'All',
                timeSpentSeconds: 120,
                answers: [
                    { questionId: q1Id, selectedOptionIndex: 1 }, // Correct
                    { questionId: q2Id, selectedOptionIndex: 1 }  // Incorrect (correct is 0)
                ]
            });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.totalQuestions, 2);
        assert.strictEqual(res.body.correctAnswers, 1);
        assert.strictEqual(res.body.accuracyPercentage, 50);
        assert.ok(Array.isArray(res.body.detailedFeedback));
        assert.strictEqual(res.body.detailedFeedback.length, 2);

        // Check Q1 feedback step-by-step explanation
        const q1Feedback = res.body.detailedFeedback.find(f => f.questionId.toString() === q1Id);
        assert.strictEqual(q1Feedback.isCorrect, true);
        assert.strictEqual(q1Feedback.correctOptionIndex, 1);
        assert.ok(q1Feedback.explanation.includes('Step 1: 10 + 10 = 20'));

        // Check Q2 feedback step-by-step explanation
        const q2Feedback = res.body.detailedFeedback.find(f => f.questionId.toString() === q2Id);
        assert.strictEqual(q2Feedback.isCorrect, false);
        assert.strictEqual(q2Feedback.correctOptionIndex, 0);
        assert.ok(q2Feedback.explanation.includes('Red is the wavelength peak'));

        console.log('✅ TEST 2 PASSED: Practice session submitted with immediate step-by-step explanations returned.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: GET /api/practice/stats - Retrieve practice performance analytics
    try {
        const res = await request(app)
            .get('/api/practice/stats')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.totalSessions, 1);
        assert.strictEqual(res.body.totalQuestionsAttempted, 2);
        assert.strictEqual(res.body.totalCorrect, 1);
        assert.strictEqual(res.body.overallAccuracy, 50);
        assert.ok(Array.isArray(res.body.topicBreakdown));
        assert.ok(Array.isArray(res.body.recentAttempts));

        console.log('✅ TEST 3 PASSED: Fetched student practice performance stats & topic breakdown analytics.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: Verify collections separation - Official assessment attempts collection is clean
    try {
        const officialAttemptsCount = await AssessmentAttempt.countDocuments({ studentId });
        assert.strictEqual(officialAttemptsCount, 0);

        const practiceAttemptsCount = await PracticeAttempt.countDocuments({ studentId });
        assert.strictEqual(practiceAttemptsCount, 1);

        console.log('✅ TEST 4 PASSED: Practice attempts stored independently without affecting official exam metrics.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    console.log('\n--------------------------------------------------');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('--------------------------------------------------\n');

    await mongoose.connection.close();
    process.exit(failed > 0 ? 1 : 0);
}

runTests();
