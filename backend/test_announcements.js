const assert = require('assert');
const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./server');
const Student = require('./models/Student');
const Announcement = require('./models/Announcement');

let adminUser = null;
let adminToken = null;

let studentA = null;
let studentAToken = null;

let studentB = null;
let studentBToken = null;

let announcementsCreated = [];

async function setupTestData() {
    // 1. Clear any existing test profiles and announcements
    await Student.deleteMany({ email: /test-announcement-.*@test.edu/ });
    await Announcement.deleteMany({});

    // 2. Create sample users
    // In our system, admins are stored in the Student collection with role='admin'
    adminUser = new Student({
        name: 'Announcement Admin',
        email: 'test-announcement-admin@test.edu',
        password: 'password123',
        role: 'admin',
        department: 'Administration',
        cgpa: 9.9,
        skills: ['Management']
    });
    await adminUser.save();
    adminToken = adminUser.getSignedJwtToken();

    // Student A: Computer Science, batch 2026, cgpa 8.5
    studentA = new Student({
        name: 'CS Student 2026',
        email: 'test-announcement-studenta@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Computer Science',
        batch: 2026,
        cgpa: 8.5,
        skills: ['Java']
    });
    await studentA.save();
    studentAToken = studentA.getSignedJwtToken();

    // Student B: Information Technology, batch 2025, cgpa 7.0
    studentB = new Student({
        name: 'IT Student 2025',
        email: 'test-announcement-studentb@test.edu',
        password: 'password123',
        role: 'student',
        department: 'Information Technology',
        batch: 2025,
        cgpa: 7.0,
        skills: ['Python']
    });
    await studentB.save();
    studentBToken = studentB.getSignedJwtToken();
}

async function cleanupTestData() {
    await Student.deleteMany({ email: /test-announcement-.*@test.edu/ });
    await Announcement.deleteMany({ title: /Test Announcement/ });
}

async function runAnnouncementTests() {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected.');

    try {
        await setupTestData();

        console.log('\n==================================================');
        console.log('Running CH-019 College Announcement & Audience Targeting Tests');
        console.log('==================================================\n');

        // TEST 1: Admin creates general announcement
        console.log('POST /api/announcements (General announcement - Admin)');
        const res1 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Test Announcement: Global Welcome',
                content: 'Welcome to the college placement platform announcement system!',
                priority: 'Low'
            });

        assert.strictEqual(res1.status, 201, 'Admin should successfully create announcement');
        assert.strictEqual(res1.body.success, true);
        assert.strictEqual(res1.body.data.title, 'Test Announcement: Global Welcome');
        announcementsCreated.push(res1.body.data);
        console.log('✅ TEST 1 PASSED: Admin successfully created global announcement.');

        // TEST 2: Student is blocked from creating announcement
        console.log('POST /api/announcements (Student block verification)');
        const res2 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${studentAToken}`)
            .send({
                title: 'Test Announcement: Rogue Student',
                content: 'Students should not be allowed to broadcast things.',
                priority: 'High'
            });

        assert.strictEqual(res2.body.message, 'Not authorized as an admin');
        console.log('✅ TEST 2 PASSED: Students are correctly blocked from creating announcements.');

        // TEST 3: Admin creates branch-targeted announcement (Computer Science only)
        console.log('POST /api/announcements (CS targeted)');
        const res3 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Test Announcement: CS Hackathon',
                content: 'Exclusively for Computer Science department students.',
                priority: 'High',
                targetBranches: ['Computer Science']
            });

        assert.strictEqual(res3.status, 201);
        announcementsCreated.push(res3.body.data);
        console.log('✅ TEST 3 PASSED: Branch-targeted announcement created.');

        // TEST 4: Admin creates batch-targeted announcement (batch 2026 only)
        console.log('POST /api/announcements (Batch 2026 targeted)');
        const res4 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Test Announcement: Batch 2026 Internship Drive',
                content: 'Special placement pre-talk for the 2026 graduating batch.',
                priority: 'Medium',
                targetBatch: 2026
            });

        assert.strictEqual(res4.status, 201);
        announcementsCreated.push(res4.body.data);
        console.log('✅ TEST 4 PASSED: Batch-targeted announcement created.');

        // TEST 5: Admin creates CGPA-targeted announcement (minCgpa: 8.0)
        console.log('POST /api/announcements (minCgpa: 8.0 targeted)');
        const res5 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Test Announcement: Elite Consulting Role',
                content: 'Required CGPA 8.0 or above to view and apply.',
                priority: 'Critical',
                minCgpa: 8.0
            });

        assert.strictEqual(res5.status, 201);
        announcementsCreated.push(res5.body.data);
        console.log('✅ TEST 5 PASSED: CGPA-targeted announcement created.');

        // TEST 6: Admin creates expired announcement
        console.log('POST /api/announcements (Expired)');
        const res6 = await request(app)
            .post('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                title: 'Test Announcement: Yesterday\'s Deadline',
                content: 'This announcement expired in the past and should not be shown to students.',
                priority: 'Medium',
                expiresAt: new Date(Date.now() - 50000)
            });

        assert.strictEqual(res6.status, 201);
        announcementsCreated.push(res6.body.data);
        console.log('✅ TEST 6 PASSED: Expired announcement created.');

        // TEST 7: Student A's announcement feed (should see all active targeted ones)
        console.log('GET /api/announcements (Student A Feed - CS, 2026, 8.5 CGPA)');
        const res7 = await request(app)
            .get('/api/announcements')
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res7.status, 200);
        // Student A should see: Global, CS-targeted, Batch 2026 targeted, minCgpa 8.0 targeted
        // Total should be 4
        assert.ok(res7.body.data.length >= 4, 'Student A should receive at least 4 eligible announcements');
        
        // Assert expired is NOT present
        const hasExpired = res7.body.data.some(a => a.title.includes('Yesterday\'s'));
        assert.strictEqual(hasExpired, false, 'Expired announcement should not be in student feed');
        console.log('✅ TEST 7 PASSED: Student A feed filtered correctly matching CS, 2026, and CGPA.');

        // TEST 8: Student B's announcement feed (IT, 2025, 7.0 CGPA)
        console.log('GET /api/announcements (Student B Feed - IT, 2025, 7.0 CGPA)');
        const res8 = await request(app)
            .get('/api/announcements')
            .set('Authorization', `Bearer ${studentBToken}`);

        assert.strictEqual(res8.status, 200);
        // Student B should only see Global (1 announcement)
        assert.strictEqual(res8.body.data.length, 1, 'Student B should receive exactly 1 eligible announcement');
        assert.strictEqual(res8.body.data[0].title, 'Test Announcement: Global Welcome');
        console.log('✅ TEST 8 PASSED: Student B feed filtered correctly, blocking CS, 2026, and high CGPA posts.');

        // TEST 9: Admin retrieves all announcements
        console.log('GET /api/announcements (Admin gets all, including expired)');
        const res9 = await request(app)
            .get('/api/announcements')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res9.status, 200);
        // Admin should see all 5 test announcements
        assert.ok(res9.body.data.length >= 5, 'Admin should retrieve all active and expired announcements');
        console.log('✅ TEST 9 PASSED: Admin retrieved all announcements with no target filters applied.');

        // TEST 10: Mark as Read verification
        const globalAnnId = announcementsCreated[0]._id;
        console.log(`PUT /api/announcements/${globalAnnId}/read (Student A marks as read)`);
        
        const res10 = await request(app)
            .put(`/api/announcements/${globalAnnId}/read`)
            .set('Authorization', `Bearer ${studentAToken}`);

        assert.strictEqual(res10.status, 200, 'Mark as read endpoint should succeed');
        assert.ok(res10.body.data.readBy.includes(studentA._id.toString()), 'readBy array should list student user ID');

        // Admin should be blocked from calling student-only mark as read
        console.log(`PUT /api/announcements/${globalAnnId}/read (Admin block verification)`);
        const res11 = await request(app)
            .put(`/api/announcements/${globalAnnId}/read`)
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(res11.status, 403, 'Admin should be blocked from marking as read');
        console.log('✅ TEST 10 PASSED: Mark-as-read tracking and permissions verified.');

        console.log('\n--------------------------------------------------');
        console.log('ANNOUNCEMENT TESTS: 10 PASSED, 0 FAILED');
        console.log('--------------------------------------------------\n');

    } catch (error) {
        console.error('TEST SUITE FAILED:', error);
        await cleanupTestData();
        await mongoose.connection.close();
        process.exit(1);
    }

    await cleanupTestData();
    await mongoose.connection.close();
    process.exit(0);
}

runAnnouncementTests();
