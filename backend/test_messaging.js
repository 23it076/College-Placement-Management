const assert = require('assert');
const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./server');
const Student = require('./models/Student');
const Company = require('./models/Company');
const Application = require('./models/Application');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');

let adminUser, adminToken;
let hrUser, hrToken;
let studentA, studentAToken;
let studentB, studentBToken;
let company;
let conversationIdStudentAdmin;
let conversationIdStudentHR;

async function setupTestData() {
    // Clean existing test documents
    await Student.deleteMany({ email: /test-msg-.*@test.edu/ });
    await Company.deleteMany({ name: /Test Messaging Company/ });
    await Application.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});

    // 1. Create Admin
    adminUser = new Student({
        name: 'Messaging Admin',
        email: 'test-msg-admin@test.edu',
        password: 'password123',
        role: 'admin',
        department: 'Administration',
        cgpa: 9.5,
        skills: ['Admin'],
    });
    await adminUser.save();
    adminToken = adminUser.getSignedJwtToken();

    // 2. Create Company & HR
    company = new Company({
        name: 'Test Messaging Company',
        role: 'Software Engineer',
        location: 'Remote',
        ctc: 12,
        eligibility: { cgpa: 7.0, skills: ['JS'], branches: ['CS'], maxBacklogs: 0 },
        description: 'Test Company',
        deadline: new Date(Date.now() + 86400000),
    });
    await company.save();

    hrUser = new Student({
        name: 'Test HR Manager',
        email: 'test-msg-hr@test.edu',
        password: 'password123',
        role: 'hr',
        companyId: company._id,
        department: 'HR',
        cgpa: 8.0,
        skills: ['Recruitment'],
    });
    await hrUser.save();
    hrToken = hrUser.getSignedJwtToken();

    // 3. Create Student A (Applied)
    studentA = new Student({
        name: 'Applied Student A',
        email: 'test-msg-studenta@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Computer Science',
        cgpa: 8.5,
        skills: ['JavaScript', 'React'],
    });
    await studentA.save();
    studentAToken = studentA.getSignedJwtToken();

    // 4. Create Student B (Not Applied)
    studentB = new Student({
        name: 'Unapplied Student B',
        email: 'test-msg-studentb@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Information Technology',
        cgpa: 7.5,
        skills: ['Python'],
    });
    await studentB.save();
    studentBToken = studentB.getSignedJwtToken();

    // 5. Create Application for Student A -> Company
    await Application.create({
        student: studentA._id,
        company: company._id,
        status: 'Applied',
    });
}

async function runTests() {
    console.log('🚀 Starting CH-021 Messaging System Backend Tests...\n');

    try {
        if (mongoose.connection.readyState === 0) {
            const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';
            console.log(`Connecting to MongoDB at ${mongoUri}...`);
            await mongoose.connect(mongoUri);
        }

        await setupTestData();
        console.log('✅ Test Data Setup Successful.');

        // Test 1: Student A sends message to Admin (Allowed)
        console.log('\n--- Test 1: Student A -> Admin Messaging ---');
        const res1 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentAToken}`)
            .send({
                recipientId: adminUser._id,
                text: 'Hello Admin, I have a query regarding placement guidelines.',
            });

        assert.strictEqual(res1.status, 201, `Expected HTTP 201, got ${res1.status}: ${JSON.stringify(res1.body)}`);
        assert.ok(res1.body.conversationId, 'Expected conversationId in response');
        conversationIdStudentAdmin = res1.body.conversationId;
        console.log('✅ PASS: Student A sent message to Admin successfully.');

        // Test 2: Admin responds to Student A (Allowed)
        console.log('\n--- Test 2: Admin -> Student A Messaging Response ---');
        const res2 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                recipientId: studentA._id,
                conversationId: conversationIdStudentAdmin,
                text: 'Hello Student A, glad to assist you. What is your query?',
            });

        assert.strictEqual(res2.status, 201, `Expected HTTP 201, got ${res2.status}`);
        console.log('✅ PASS: Admin responded in existing conversation successfully.');

        // Test 3: Student A sends message to Applied HR (Allowed)
        console.log('\n--- Test 3: Student A -> Applied HR Messaging ---');
        const res3 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentAToken}`)
            .send({
                recipientId: hrUser._id,
                text: 'Dear HR, I have submitted my application for Software Engineer position.',
            });

        assert.strictEqual(res3.status, 201, `Expected HTTP 201, got ${res3.status}`);
        conversationIdStudentHR = res3.body.conversationId;
        console.log('✅ PASS: Student A sent message to Applied Company HR.');

        // Test 4: HR responds to Student A (Allowed)
        console.log('\n--- Test 4: HR -> Student A Messaging Response ---');
        const res4 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${hrToken}`)
            .send({
                recipientId: studentA._id,
                text: 'Thank you for applying. We are reviewing your resume.',
            });

        assert.strictEqual(res4.status, 201, `Expected HTTP 201, got ${res4.status}`);
        console.log('✅ PASS: HR sent message to applicant student.');

        // Test 5: Student B attempts to send message to HR (Forbidden - Not Applied)
        console.log('\n--- Test 5: Student B -> HR Messaging Attempt (Unapplied - Must Fail) ---');
        const res5 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentBToken}`)
            .send({
                recipientId: hrUser._id,
                text: 'Hello HR, please hire me directly!',
            });

        assert.strictEqual(res5.status, 403, `Expected HTTP 403 Forbidden, got ${res5.status}`);
        assert.ok(res5.body.message.includes('restricted'), 'Expected application restriction message');
        console.log('✅ PASS: Unapplied student message attempt correctly blocked with 403 Forbidden.');

        // Test 6: Student A attempts to send message to Student B (Forbidden - Peer Student Disallowed)
        console.log('\n--- Test 6: Student A -> Student B Messaging Attempt (Peer Student - Must Fail) ---');
        const res6 = await request(app)
            .post('/api/messages/send')
            .set('Authorization', `Bearer ${studentAToken}`)
            .send({
                recipientId: studentB._id,
                text: 'Hey student B, check this out.',
            });

        assert.strictEqual(res6.status, 403, `Expected HTTP 403 Forbidden, got ${res6.status}`);
        console.log('✅ PASS: Direct peer student messaging attempt correctly blocked with 403 Forbidden.');

        // Test 7: Get Conversations for Student A
        console.log('\n--- Test 7: GET /api/messages/conversations for Student A ---');
        const res7 = await request(app)
            .get('/api/messages/conversations')
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res7.status, 200);
        assert.strictEqual(res7.body.length, 2, 'Student A should have 2 active conversations (Admin & HR)');
        assert.ok(res7.body[0].unreadCount >= 0, 'Unread count present on conversation');
        console.log(`✅ PASS: Retrieved ${res7.body.length} conversation threads for Student A.`);

        // Test 8: Get Messages for Thread and auto-mark as read
        console.log('\n--- Test 8: GET /api/messages/:conversationId for Student A ---');
        const res8 = await request(app)
            .get(`/api/messages/${conversationIdStudentHR}`)
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res8.status, 200);
        assert.strictEqual(res8.body.messages.length, 2, 'Should retrieve 2 messages in Student-HR thread');
        assert.strictEqual(res8.body.messages[1].read, true, 'HR message should now be marked as read');
        console.log('✅ PASS: Thread history retrieved and unread messages marked as read.');

        // Test 9: Unauthorized user attempts to view thread (Student B accessing Student A <-> HR thread)
        console.log('\n--- Test 9: GET /api/messages/:conversationId by Unauthorized User (Student B) ---');
        const res9 = await request(app)
            .get(`/api/messages/${conversationIdStudentHR}`)
            .set('Authorization', `Bearer ${studentBToken}`);

        assert.strictEqual(res9.status, 403, `Expected HTTP 403 Forbidden, got ${res9.status}`);
        console.log('✅ PASS: Unauthorized thread viewing attempt blocked with 403 Forbidden.');

        console.log('\n🎉 ALL CH-021 MESSAGING BACKEND TESTS PASSED SUCCESSFULLY! (9/9)\n');
    } catch (err) {
        console.error('❌ MESSAGING BACKEND TEST FAILED:', err);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

runTests();
