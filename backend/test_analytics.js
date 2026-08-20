const assert = require('assert');
const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./server');
const Student = require('./models/Student');
const Company = require('./models/Company');
const Application = require('./models/Application');
const AssessmentAttempt = require('./models/AssessmentAttempt');
const PracticeAttempt = require('./models/PracticeAttempt');
const ResumeAnalysis = require('./models/ResumeAnalysis');

let adminUser, adminToken;
let hrUser, hrToken;
let studentA, studentAToken;
let studentB, studentBToken;
let company;

async function setupTestData() {
    // Clean test data
    await Student.deleteMany({ email: /test-analytics-.*@test.edu/ });
    await Company.deleteMany({ name: /Analytics Tech Corp/ });
    await Application.deleteMany({});
    await AssessmentAttempt.deleteMany({});
    await PracticeAttempt.deleteMany({});
    await ResumeAnalysis.deleteMany({});

    // 1. Create Admin
    adminUser = new Student({
        name: 'Analytics Admin',
        email: 'test-analytics-admin@test.edu',
        password: 'password123',
        role: 'admin',
        department: 'Administration',
        cgpa: 9.8,
        skills: ['Analytics'],
    });
    await adminUser.save();
    adminToken = adminUser.getSignedJwtToken();

    // 2. Create Company & HR
    company = new Company({
        name: 'Analytics Tech Corp',
        role: 'Cloud Architect',
        location: 'Bengaluru',
        ctc: 18,
        eligibility: { cgpa: 7.5, skills: ['AWS'], branches: ['CS', 'IT'], maxBacklogs: 0 },
        description: 'Leading Cloud Services Firm',
        deadline: new Date(Date.now() + 864000000),
    });
    await company.save();

    hrUser = new Student({
        name: 'Analytics HR Lead',
        email: 'test-analytics-hr@test.edu',
        password: 'password123',
        role: 'hr',
        companyId: company._id,
        department: 'HR',
        cgpa: 8.2,
        skills: ['Recruitment'],
    });
    await hrUser.save();
    hrToken = hrUser.getSignedJwtToken();

    // 3. Create Student A (CS, Placed)
    studentA = new Student({
        name: 'CS Student A',
        email: 'test-analytics-studenta@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Computer Science',
        cgpa: 8.8,
        skills: ['React', 'Node.js', 'MongoDB'],
    });
    await studentA.save();
    studentAToken = studentA.getSignedJwtToken();

    // 4. Create Student B (IT, Applied)
    studentB = new Student({
        name: 'IT Student B',
        email: 'test-analytics-studentb@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Information Technology',
        cgpa: 7.5,
        skills: ['Python', 'SQL'],
    });
    await studentB.save();
    studentBToken = studentB.getSignedJwtToken();

    // 5. Seed Assessment Attempt for Student A
    await AssessmentAttempt.create({
        studentId: studentA._id,
        assessmentId: new mongoose.Types.ObjectId(),
        status: 'SUBMITTED',
        totalScore: 85,
    });

    // 6. Seed Practice Attempt for Student A
    await PracticeAttempt.create({
        studentId: studentA._id,
        topic: 'Quantitative',
        totalQuestions: 10,
        correctAnswers: 9,
        score: 9,
    });

    // 7. Seed Resume Analysis for Student A
    await ResumeAnalysis.create({
        studentId: studentA._id,
        overallScore: 88,
        formattingScore: 90,
        skillMatchScore: 85,
        detectedSkills: ['React', 'Node.js'],
    });

    // 8. Seed Applications
    await Application.create({
        student: studentA._id,
        company: company._id,
        status: 'Selected',
    });

    await Application.create({
        student: studentB._id,
        company: company._id,
        status: 'Applied',
    });
}

async function runTests() {
    console.log('🚀 Starting CH-023 Analytics System Backend Tests...\n');

    try {
        if (mongoose.connection.readyState === 0) {
            const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';
            console.log(`Connecting to MongoDB at ${mongoUri}...`);
            await mongoose.connect(mongoUri);
        }

        await setupTestData();
        console.log('✅ Test Data Setup Successful.');

        // Test 1: Student Analytics Endpoint (GET /api/analytics/student)
        console.log('\n--- Test 1: GET /api/analytics/student ---');
        const res1 = await request(app)
            .get('/api/analytics/student')
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res1.status, 200, `Expected 200, got ${res1.status}`);
        assert.ok(res1.body.readinessScore > 0, 'Expected positive readinessScore');
        assert.strictEqual(res1.body.radarData.length, 5, 'Expected 5 radar chart metrics for Recharts');
        assert.strictEqual(res1.body.resumeStats.overallScore, 88);
        assert.strictEqual(res1.body.applicationStats.totalApplications, 1);
        console.log(`✅ PASS: Student analytics calculated. Readiness Score: ${res1.body.readinessScore}`);

        // Test 2: College Aggregate Analytics Endpoint (GET /api/analytics/college)
        console.log('\n--- Test 2: GET /api/analytics/college (Admin Access) ---');
        const res2 = await request(app)
            .get('/api/analytics/college')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res2.status, 200, `Expected 200, got ${res2.status}`);
        assert.ok(res2.body.overview.totalStudents >= 2, 'Expected at least 2 students in overview');
        assert.ok(res2.body.overview.placedStudentsCount >= 1, 'Expected at least 1 placed student');
        assert.ok(Array.isArray(res2.body.departmentMetrics), 'Expected departmentMetrics array');
        assert.ok(Array.isArray(res2.body.placementTrends), 'Expected placementTrends array for Recharts');
        console.log('✅ PASS: College-wide aggregate analytics pipeline executed successfully.');

        // Test 3: Unauthorized College Analytics Access Attempt (Student - Must Fail)
        console.log('\n--- Test 3: GET /api/analytics/college (Student Access - Must Fail) ---');
        const res3 = await request(app)
            .get('/api/analytics/college')
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res3.status, 403, `Expected HTTP 403 Forbidden, got ${res3.status}`);
        console.log('✅ PASS: Non-admin access to college analytics correctly blocked with 403 Forbidden.');

        // Test 4: Company Funnel Analytics Endpoint (GET /api/analytics/company)
        console.log('\n--- Test 4: GET /api/analytics/company (HR Access) ---');
        const res4 = await request(app)
            .get('/api/analytics/company')
            .set('Authorization', `Bearer ${hrToken}`);

        assert.strictEqual(res4.status, 200, `Expected 200, got ${res4.status}`);
        assert.strictEqual(res4.body.totalApplications, 2, 'Expected 2 total applications for company');
        assert.ok(Array.isArray(res4.body.funnelData), 'Expected funnelData array for Recharts');
        assert.strictEqual(res4.body.funnelData.length, 6, 'Expected 6 funnel stages');
        console.log('✅ PASS: Company recruitment funnel analytics executed successfully.');

        console.log('\n🎉 ALL CH-023 ANALYTICS ENGINE TESTS PASSED SUCCESSFULLY! (4/4)\n');
    } catch (err) {
        console.error('❌ ANALYTICS ENGINE TEST FAILED:', err);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

runTests();
