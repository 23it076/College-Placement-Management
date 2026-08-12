/**
 * Security Event & Audit Logging Test Suite for CH-003
 * Tests LOGIN_SUCCESS, LOGIN_FAILURE, ROLE_ACCESS_DENIED, No Password Logging,
 * Admin Audit Log API, RBAC Protection, Filtering, Pagination, and Fail-Safe Behavior.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_audit_jwt_secret_key_123';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const request = require('supertest');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('./server');
const Student = require('./models/Student');
const SecurityEvent = require('./models/SecurityEvent');
const { logSecurityEvent } = require('./utils/auditLogger');

let studentToken = '';
let adminToken = '';
let studentUser = null;
let adminUser = null;

async function setupTestData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Student.deleteMany({ email: { $in: ['testaudit_student@college.edu', 'testaudit_admin@college.edu'] } });
    await SecurityEvent.deleteMany({});

    studentUser = await Student.create({
        name: 'Audit Student',
        email: 'testaudit_student@college.edu',
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        skills: ['React', 'Node.js'],
        role: 'student'
    });

    adminUser = await Student.create({
        name: 'Audit Admin',
        email: 'testaudit_admin@college.edu',
        password: 'adminpassword123',
        department: 'Administration',
        cgpa: 9.9,
        skills: ['Management'],
        role: 'admin'
    });

    studentToken = studentUser.getSignedJwtToken();
    adminToken = adminUser.getSignedJwtToken();
}

async function runAuditTests() {
    console.log('\n==================================================');
    console.log('Running CH-003 Security Audit Logging Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupTestData();

    // Test 1: Successful login creates LOGIN_SUCCESS audit event
    try {
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'testaudit_student@college.edu', password: 'password123' });

        const event = await SecurityEvent.findOne({ eventType: 'LOGIN_SUCCESS', actorEmail: 'testaudit_student@college.edu' });
        assert.ok(event, 'LOGIN_SUCCESS event record not found');
        assert.strictEqual(event.success, true);
        assert.strictEqual(event.actorRole, 'student');
        console.log('✅ TEST 1 PASSED: Successful login created LOGIN_SUCCESS audit event.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: Failed login creates LOGIN_FAILURE audit event
    try {
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'testaudit_student@college.edu', password: 'wrongpassword' });

        const event = await SecurityEvent.findOne({ eventType: 'LOGIN_FAILURE', actorEmail: 'testaudit_student@college.edu' });
        assert.ok(event, 'LOGIN_FAILURE event record not found');
        assert.strictEqual(event.success, false);
        assert.strictEqual(event.severity, 'MEDIUM');
        console.log('✅ TEST 2 PASSED: Failed login created LOGIN_FAILURE audit event.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: Unauthorized role access creates ROLE_ACCESS_DENIED audit event
    try {
        const res = await request(app)
            .get('/api/admin/stats')
            .set('Authorization', `Bearer ${studentToken}`);

        assert.strictEqual(res.status, 403);
        const event = await SecurityEvent.findOne({ eventType: 'ROLE_ACCESS_DENIED', actorEmail: 'testaudit_student@college.edu' });
        assert.ok(event, 'ROLE_ACCESS_DENIED event record not found');
        assert.strictEqual(event.severity, 'HIGH');
        console.log('✅ TEST 3 PASSED: Forbidden student access logged ROLE_ACCESS_DENIED event.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: Audit records do NOT log passwords or JWT tokens
    try {
        const events = await SecurityEvent.find({});
        for (const evt of events) {
            const str = JSON.stringify(evt);
            assert.strictEqual(str.includes('password123'), false, 'Found raw password in audit record!');
            assert.strictEqual(str.includes('test_audit_jwt_secret_key'), false, 'Found JWT secret in audit record!');
        }
        console.log('✅ TEST 4 PASSED: Confirmed zero raw passwords or JWT secrets in audit records.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    // Test 5: Unauthorized users (students / unauthenticated) cannot access audit records
    try {
        const resUnauth = await request(app).get('/api/security/logs');
        assert.strictEqual(resUnauth.status, 401);

        const resStudent = await request(app)
            .get('/api/security/logs')
            .set('Authorization', `Bearer ${studentToken}`);
        assert.strictEqual(resStudent.status, 403);

        console.log('✅ TEST 5 PASSED: Audit logs endpoint protected from unauthorized student/anonymous access.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err.message);
        failed++;
    }

    // Test 6: Authorized administrator can retrieve audit records
    try {
        const resAdmin = await request(app)
            .get('/api/security/logs')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(resAdmin.status, 200);
        assert.strictEqual(resAdmin.body.success, true);
        assert.ok(Array.isArray(resAdmin.body.data));
        assert.ok(resAdmin.body.total >= 3);
        console.log('✅ TEST 6 PASSED: Authorized admin successfully retrieved audit records.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 6 FAILED:', err.message);
        failed++;
    }

    // Test 7: Pagination and Filtering work on Audit API
    try {
        const resFiltered = await request(app)
            .get('/api/security/logs?eventType=LOGIN_FAILURE&limit=1&page=1')
            .set('Authorization', `Bearer ${adminToken}`);

        assert.strictEqual(resFiltered.status, 200);
        assert.strictEqual(resFiltered.body.data.length, 1);
        assert.strictEqual(resFiltered.body.data[0].eventType, 'LOGIN_FAILURE');
        assert.strictEqual(resFiltered.body.page, 1);
        console.log('✅ TEST 7 PASSED: Audit log filtering (eventType=LOGIN_FAILURE) and pagination working.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 7 FAILED:', err.message);
        failed++;
    }

    // Test 8: Audit Logging Fail-Safe behavior (logging failure does not crash business pipeline)
    try {
        // Pass invalid model call simulating database error inside logSecurityEvent
        let errorThrown = false;
        try {
            await logSecurityEvent({
                eventType: 'INVALID_ENUM_VALUE_TEST', // Will fail schema validation
                severity: 'INVALID_SEVERITY'
            });
        } catch (err) {
            errorThrown = true;
        }

        assert.strictEqual(errorThrown, false, 'logSecurityEvent unexpectedly threw an error!');
        console.log('✅ TEST 8 PASSED: Audit logging fail-safe verified (handled gracefully without throwing).');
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

runAuditTests();
