const assert = require('assert');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./server');
const Student = require('./models/Student');
const Company = require('./models/Company');

let adminUser, adminToken;
let studentUser, studentToken;
let expiredStudentToken;
let hrUser, hrToken;
let company;

async function setupTestData() {
    await Student.deleteMany({ email: /test-secsuite-.*@test.edu/ });
    await Company.deleteMany({ name: /SecSuite Tech/ });

    // 1. Create Admin
    adminUser = new Student({
        name: 'SecSuite Admin',
        email: 'test-secsuite-admin@test.edu',
        password: 'password123',
        role: 'admin',
        department: 'Administration',
        cgpa: 9.9,
        skills: ['Security'],
    });
    await adminUser.save();
    adminToken = adminUser.getSignedJwtToken();

    // 2. Create Student
    studentUser = new Student({
        name: 'SecSuite Student',
        email: 'test-secsuite-student@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Computer Science',
        cgpa: 8.0,
        skills: ['Java'],
    });
    await studentUser.save();
    studentToken = studentUser.getSignedJwtToken();

    // Expired JWT token
    expiredStudentToken = jwt.sign(
        { id: studentUser._id, role: studentUser.role },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '-1s' }
    );

    // 3. Create Company & HR
    company = new Company({
        name: 'SecSuite Tech',
        role: 'Security Engineer',
        location: 'Remote',
        ctc: 15,
        eligibility: { cgpa: 7.0, skills: ['Security'], branches: ['CS'], maxBacklogs: 0 },
        description: 'Cybersecurity Firm',
        deadline: new Date(Date.now() + 864000000),
    });
    await company.save();

    hrUser = new Student({
        name: 'SecSuite HR',
        email: 'test-secsuite-hr@test.edu',
        password: 'password123',
        role: 'hr',
        companyId: company._id,
        department: 'HR',
        cgpa: 8.5,
        skills: ['Recruitment'],
    });
    await hrUser.save();
    hrToken = hrUser.getSignedJwtToken();
}

async function runSecurityTests() {
    console.log('🚀 Starting CH-025 Security & Authorization Negative Test Suite...\n');

    try {
        if (mongoose.connection.readyState === 0) {
            const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';
            await mongoose.connect(mongoUri);
        }

        await setupTestData();
        console.log('✅ Test Data Setup Successful.');

        // 1. Unauthenticated Requests (401 Unauthorized)
        console.log('\n--- Scenario 1: Unauthenticated Endpoint Requests ---');
        const res1 = await request(app).get('/api/admin/stats');
        assert.strictEqual(res1.status, 401, `Expected 401, got ${res1.status}`);

        const res2 = await request(app).get('/api/analytics/college');
        assert.strictEqual(res2.status, 401, `Expected 401, got ${res2.status}`);

        const res3 = await request(app).get('/api/messages/conversations');
        assert.strictEqual(res3.status, 401, `Expected 401, got ${res3.status}`);
        console.log('✅ PASS: Anonymous requests blocked with 401 Unauthorized.');

        // 2. Invalid or Tampered Token (401 Unauthorized)
        console.log('\n--- Scenario 2: Invalid / Tampered Token Requests ---');
        const res4 = await request(app)
            .get('/api/admin/stats')
            .set('Authorization', 'Bearer invalid.tampered.jwttoken');
        assert.strictEqual(res4.status, 401, `Expected 401, got ${res4.status}`);
        console.log('✅ PASS: Invalid token request blocked with 401 Unauthorized.');

        // 3. Expired Token (401 Unauthorized)
        console.log('\n--- Scenario 3: Expired Token Requests ---');
        const res5 = await request(app)
            .get('/api/messages/conversations')
            .set('Authorization', `Bearer ${expiredStudentToken}`);
        assert.strictEqual(res5.status, 401, `Expected 401, got ${res5.status}`);
        console.log('✅ PASS: Expired token request blocked with 401 Unauthorized.');

        // 4. Student Role RBAC Violation on Admin Endpoints (403 Forbidden)
        console.log('\n--- Scenario 4: Student Role RBAC Violations on Admin Endpoints ---');
        const res6 = await request(app)
            .get('/api/admin/stats')
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(res6.status, 403, `Expected 403, got ${res6.status}`);

        const res7 = await request(app)
            .get('/api/analytics/college')
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(res7.status, 403, `Expected 403, got ${res7.status}`);

        const res8 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ title: 'Hacked', content: 'Unauthorized broadcast', priority: 'High' });
        assert.strictEqual(res8.status, 403, `Expected 403, got ${res8.status}`);
        console.log('✅ PASS: Student attempts on admin endpoints blocked with 403 Forbidden.');

        // 5. Student Role RBAC Violation on HR Endpoints (403 Forbidden)
        console.log('\n--- Scenario 5: Student Role RBAC Violations on HR Endpoints ---');
        const res9 = await request(app)
            .get('/api/analytics/company')
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(res9.status, 403, `Expected 403, got ${res9.status}`);
        console.log('✅ PASS: Student attempts on HR endpoints blocked with 403 Forbidden.');

        // 6. Unauthorized Messaging Attempts (403 Forbidden)
        console.log('\n--- Scenario 6: Unauthorized Peer Messaging Attempts ---');
        const res10 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ recipientId: hrUser._id, text: 'Spam message' });
        assert.strictEqual(res10.status, 403, `Expected 403, got ${res10.status}`);

        const res11 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ recipientId: studentUser._id, text: 'Self / peer spam' });
        assert.ok([400, 403].includes(res11.status), `Expected 400 or 403, got ${res11.status}`);
        console.log('✅ PASS: Unauthorized messaging attempts blocked with 403/400.');

        // 7. Malicious File Upload Boundary Checks
        console.log('\n--- Scenario 7: Malicious File Upload Boundary Checks ---');
        const res12 = await request(app)
            .post('/api/resume-analysis/analyze')
            .set('Authorization', `Bearer ${studentToken}`)
            .attach('resume', Buffer.from('malicious script'), 'virus.exe');
        assert.ok([400, 422].includes(res12.status), `Expected 400/422, got ${res12.status}`);
        console.log('✅ PASS: Malicious file upload extension rejected cleanly.');

        // 8. NoSQL Injection Query Parameter Handling
        console.log('\n--- Scenario 8: NoSQL Injection Query Parameter Sanitization ---');
        const res13 = await request(app)
            .post('/api/auth/login')
            .send({ email: { $gt: '' }, password: 'password123' });
        assert.ok([400, 401].includes(res13.status), `Expected 400/401, got ${res13.status}`);
        console.log('✅ PASS: NoSQL injection payload safely handled without authentication bypass.');

        console.log('\n🎉 ALL CH-025 SECURITY & AUTHORIZATION TESTS PASSED SUCCESSFULLY! (8/8)\n');
    } catch (err) {
        console.error('❌ SECURITY SUITE TEST FAILED:', err);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

runSecurityTests();
