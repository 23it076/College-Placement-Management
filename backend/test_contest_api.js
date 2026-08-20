/**
 * Contest Management API & Scoring Engine Test Suite for CH-012
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_contest_jwt_secret_key_888';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const Question = require('./models/Question');
const Contest = require('./models/Contest');
const ContestAttempt = require('./models/ContestAttempt');

let adminToken = '';
let student1Token = '';
let student2Token = '';
let student3Token = '';

let adminId = null;
let student1Id = null;
let student2Id = null;
let student3Id = null;

let q1Id = null;
let q2Id = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $regex: /^contest_.*@college.edu/ } });
    await Question.deleteMany({ questionText: { $regex: /^Contest Test Q/ } });
    await Contest.deleteMany({ title: { $regex: /^Contest Test/ } });
    await ContestAttempt.deleteMany({});

    const admin = await Student.create({
        name: 'Contest Admin',
        email: 'contest_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 10.0,
        role: 'admin'
    });

    const student1 = await Student.create({
        name: 'Candidate A (Slow)',
        email: 'contest_stud1@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        role: 'student'
    });

    const student2 = await Student.create({
        name: 'Candidate B (Fast)',
        email: 'contest_stud2@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 9.0,
        role: 'student'
    });

    const student3 = await Student.create({
        name: 'Candidate C (Top Scorer)',
        email: 'contest_stud3@college.edu',
        password: 'password123',
        department: 'Information Technology',
        cgpa: 9.5,
        role: 'student'
    });

    adminToken = admin.getSignedJwtToken();
    student1Token = student1.getSignedJwtToken();
    student2Token = student2.getSignedJwtToken();
    student3Token = student3.getSignedJwtToken();

    adminId = admin._id.toString();
    student1Id = student1._id.toString();
    student2Id = student2._id.toString();
    student3Id = student3._id.toString();

    const q1 = await Question.create({
        questionText: 'Contest Test Q1',
        options: ['Opt A', 'Opt B'],
        correctOptionIndex: 0,
        topic: 'Aptitude',
        marks: 10,
        createdBy: admin._id
    });

    const q2 = await Question.create({
        questionText: 'Contest Test Q2',
        options: ['Opt X', 'Opt Y'],
        correctOptionIndex: 1,
        topic: 'Technical',
        marks: 5,
        createdBy: admin._id
    });

    q1Id = q1._id.toString();
    q2Id = q2._id.toString();
}

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-012 Contest Management & Tie-Breaker Tests');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    let activeContestId = null;
    let expiredContestId = null;

    // Test 1: POST /api/contests - Admin creates active contest & student creation is blocked
    try {
        // Non-admin blocked
        const forbiddenRes = await request(app)
            .post('/api/contests')
            .set('Authorization', `Bearer ${student1Token}`)
            .send({
                title: 'Unauthorized Contest',
                durationMinutes: 30,
                startTime: new Date(),
                endTime: new Date(Date.now() + 3600000)
            });

        assert.strictEqual(forbiddenRes.status, 403);

        // Admin creates active contest
        const now = Date.now();
        const activeRes = await request(app)
            .post('/api/contests')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Contest Test Speed Challenge',
                description: 'Competitive aptitude contest',
                durationMinutes: 60,
                startTime: new Date(now - 600000), // Started 10 mins ago
                endTime: new Date(now + 3600000),  // Ends in 1 hour
                questionIds: [q1Id, q2Id],
                isPublished: true
            });

        assert.strictEqual(activeRes.status, 201);
        assert.strictEqual(activeRes.body.totalMarks, 15);
        activeContestId = activeRes.body._id;

        // Admin creates expired contest (ended 1 hour ago)
        const expiredRes = await request(app)
            .post('/api/contests')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Contest Test Expired Challenge',
                durationMinutes: 30,
                startTime: new Date(now - 7200000),
                endTime: new Date(now - 3600000),
                isPublished: true
            });

        expiredContestId = expiredRes.body._id;

        console.log('✅ TEST 1 PASSED: Admin created contest with scheduled window & student creation blocked.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: POST /api/contests/:id/join - Late join on expired contest blocked
    try {
        const joinExpiredRes = await request(app)
            .post(`/api/contests/${expiredContestId}/join`)
            .set('Authorization', `Bearer ${student1Token}`);

        assert.strictEqual(joinExpiredRes.status, 403);
        assert.ok(joinExpiredRes.body.message.includes('ended'));

        console.log('✅ TEST 2 PASSED: Joining contest past global end timestamp strictly blocked.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: Concurrent Candidate Submissions & Tie-Breaking Leaderboard Evaluation
    try {
        // Join active contest for all 3 candidates
        await request(app).post(`/api/contests/${activeContestId}/join`).set('Authorization', `Bearer ${student1Token}`);
        await request(app).post(`/api/contests/${activeContestId}/join`).set('Authorization', `Bearer ${student2Token}`);
        await request(app).post(`/api/contests/${activeContestId}/join`).set('Authorization', `Bearer ${student3Token}`);

        // Candidate A (Slow): Answers Q1 correctly (+10), Q2 wrong. Score: 10, Time: 300 seconds
        const att1 = await ContestAttempt.findOne({ studentId: student1Id, contestId: activeContestId });
        att1.totalScore = 10;
        att1.timeSpentSeconds = 300;
        att1.submitTime = new Date(Date.now() - 50000);
        att1.status = 'SUBMITTED';
        await att1.save();

        // Candidate B (Fast): Answers Q1 correctly (+10), Q2 wrong. Score: 10, Time: 120 seconds (FASTER!)
        const att2 = await ContestAttempt.findOne({ studentId: student2Id, contestId: activeContestId });
        att2.totalScore = 10;
        att2.timeSpentSeconds = 120;
        att2.submitTime = new Date(Date.now() - 40000);
        att2.status = 'SUBMITTED';
        await att2.save();

        // Candidate C (Top Scorer): Answers Q1 (+10) and Q2 (+5) correctly. Score: 15, Time: 250 seconds
        const att3 = await ContestAttempt.findOne({ studentId: student3Id, contestId: activeContestId });
        att3.totalScore = 15;
        att3.timeSpentSeconds = 250;
        att3.submitTime = new Date(Date.now() - 30000);
        att3.status = 'SUBMITTED';
        await att3.save();

        // Retrieve Leaderboard
        const lbRes = await request(app)
            .get(`/api/contests/${activeContestId}/leaderboard`)
            .set('Authorization', `Bearer ${student1Token}`);

        assert.strictEqual(lbRes.status, 200);
        assert.strictEqual(lbRes.body.totalParticipants, 3);
        const lb = lbRes.body.leaderboard;

        // Rank 1: Candidate C (Top score 15)
        assert.strictEqual(lb[0].rank, 1);
        assert.strictEqual(lb[0].totalScore, 15);
        assert.strictEqual(lb[0].name, 'Candidate C (Top Scorer)');

        // Rank 2: Candidate B (Score 10, Time 120s - Wins tie-breaker over Candidate A!)
        assert.strictEqual(lb[1].rank, 2);
        assert.strictEqual(lb[1].totalScore, 10);
        assert.strictEqual(lb[1].timeSpentSeconds, 120);
        assert.strictEqual(lb[1].name, 'Candidate B (Fast)');

        // Rank 3: Candidate A (Score 10, Time 300s)
        assert.strictEqual(lb[2].rank, 3);
        assert.strictEqual(lb[2].totalScore, 10);
        assert.strictEqual(lb[2].timeSpentSeconds, 300);
        assert.strictEqual(lb[2].name, 'Candidate A (Slow)');

        console.log('✅ TEST 3 PASSED: Leaderboard correctly sorted by score and speed tie-breaker (Candidate B ranked higher than Candidate A).');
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
