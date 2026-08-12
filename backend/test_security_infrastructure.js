/**
 * Security Infrastructure Test Suite for CH-002
 * Validates Rate Limiting, Helmet Security Headers, JSON Error Handling, and NoSQL Sanitization.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key';

const request = require('supertest');
const assert = require('assert');
const app = require('./server');

async function runTests() {
    console.log('\n==================================================');
    console.log('Running CH-002 Security Infrastructure Test Suite');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    // Test 1: Helmet Security Headers
    try {
        const res = await request(app).get('/');
        assert.strictEqual(res.status, 200);
        assert.ok(res.headers['x-content-type-options'], 'Missing X-Content-Type-Options header');
        assert.ok(res.headers['x-frame-options'], 'Missing X-Frame-Options header');
        console.log('✅ TEST 1 PASSED: Security HTTP Headers applied by Helmet.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: Malformed JSON Payload Handling
    try {
        const res = await request(app)
            .post('/api/auth/login')
            .set('Content-Type', 'application/json')
            .send('{"email": "test@example.com", "password": '); // Intentional syntax error

        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.body.message, 'Malformed JSON payload provided');
        console.log('✅ TEST 2 PASSED: Malformed JSON payload caught and returned 400 Bad Request.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: NoSQL Injection Sanitization
    try {
        let capturedBody = null;
        app.post('/test-nosql-sanitization', (req, res) => {
            capturedBody = req.body;
            res.json({ body: req.body });
        });

        await request(app)
            .post('/test-nosql-sanitization')
            .send({
                email: 'student@example.com',
                '$gt': '',
                nested: { '$where': '1==1', validField: 'hello' }
            });

        assert.strictEqual(capturedBody.$gt, undefined, '$gt operator was not sanitized');
        assert.strictEqual(capturedBody.nested.$where, undefined, 'nested $where operator was not sanitized');
        assert.strictEqual(capturedBody.nested.validField, 'hello', 'validField was mutated');
        console.log('✅ TEST 3 PASSED: NoSQL query injection keys ($) successfully sanitized.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: Auth Rate Limiting (/api/auth/login)
    try {
        let rateLimitedResponse = null;
        // In test mode, authLimiter max is 5
        for (let i = 0; i < 7; i++) {
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: `test${i}@example.com`, password: 'wrongpassword' });

            if (res.status === 429) {
                rateLimitedResponse = res;
                break;
            }
        }

        assert.ok(rateLimitedResponse, 'Expected HTTP 429 Rate Limit response after exceeding threshold');
        assert.strictEqual(rateLimitedResponse.status, 429);
        assert.ok(
            rateLimitedResponse.body.message.includes('Too many authentication attempts'),
            `Unexpected error message: ${rateLimitedResponse.body.message}`
        );
        console.log('✅ TEST 4 PASSED: Auth rate limiting triggered HTTP 429 Too Many Requests.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    console.log('\n--------------------------------------------------');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('--------------------------------------------------\n');

    if (failed > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

runTests();
