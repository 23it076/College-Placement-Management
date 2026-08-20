const assert = require('assert');
const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./server');
const Student = require('./models/Student');
const Certification = require('./models/Certification');

let studentUser = null;
let studentToken = null;

async function setupTestData() {
    // 1. Clear any existing test student
    await Student.deleteMany({ email: /test-gap-student@test.edu/ });

    // 2. Create sample student profile with specific skills
    studentUser = new Student({
        name: 'Skill Gap Tester',
        email: `test-gap-student@test.edu`,
        password: 'password123',
        department: 'Computer Science',
        cgpa: 8.5,
        skills: ['React', 'JavaScript', 'HTML'] // missing CSS, TypeScript, Git, Tailwind CSS for Frontend Developer
    });
    await studentUser.save();

    // 3. Generate token
    studentToken = studentUser.getSignedJwtToken();
}

async function cleanupTestData() {
    if (studentUser) {
        await Student.deleteMany({ _id: studentUser._id });
    }
}

async function runSkillGapTests() {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected.');

    try {
        await setupTestData();

        console.log('\n==================================================');
        console.log('Running CH-017 Skill Gap Analysis & Recommendation Tests');
        console.log('==================================================\n');

        // TEST 1: Calculate gap delta for Frontend Developer (missing CSS, TypeScript, Git, Tailwind CSS)
        console.log('POST /api/skills/gap-analysis (Frontend Developer)');
        const res1 = await request(app)
            .post('/api/skills/gap-analysis')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ targetRole: 'Frontend Developer' });

        assert.strictEqual(res1.status, 200, 'Frontend developer analysis should succeed');
        assert.strictEqual(res1.body.success, true);
        assert.strictEqual(res1.body.targetRole, 'Frontend Developer');
        assert.ok(Array.isArray(res1.body.missingSkills), 'missingSkills should be an array');
        
        // Expected missing: CSS, TypeScript, Git, Tailwind CSS
        const missingLower = res1.body.missingSkills.map(s => s.toLowerCase());
        assert.ok(missingLower.includes('css'), 'Missing list should include CSS');
        assert.ok(missingLower.includes('typescript'), 'Missing list should include TypeScript');
        assert.ok(missingLower.includes('git'), 'Missing list should include Git');
        assert.ok(missingLower.includes('tailwind css'), 'Missing list should include Tailwind CSS');
        assert.ok(!missingLower.includes('react'), 'React is possessed and should not be missing');
        assert.ok(!missingLower.includes('javascript'), 'JavaScript is possessed and should not be missing');
        assert.ok(!missingLower.includes('html'), 'HTML is possessed and should not be missing');

        // Check recommendations
        assert.ok(Array.isArray(res1.body.recommendations), 'recommendations should be an array');
        assert.ok(res1.body.recommendations.length > 0, 'Should return certification recommendations');
        
        // Assert recommended courses teach the missing skills
        const hasMetaFront = res1.body.recommendations.some(c => c.name.includes('Meta Front-End'));
        const hasResponsive = res1.body.recommendations.some(c => c.name.includes('Responsive Web'));
        assert.ok(hasMetaFront || hasResponsive, 'Should recommend Meta Front-End or Responsive Web Design certification');
        
        console.log('✅ TEST 1 PASSED: Skill gap delta and matched recommendations calculated correctly.');

        // TEST 2: Calculate gap delta for DevOps Engineer (missing all required skills)
        console.log('POST /api/skills/gap-analysis (DevOps Engineer)');
        const res2 = await request(app)
            .post('/api/skills/gap-analysis')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ targetRole: 'DevOps Engineer' });

        assert.strictEqual(res2.status, 200, 'DevOps engineer analysis should succeed');
        assert.strictEqual(res2.body.missingSkills.length, res2.body.requiredSkills.length, 'All required DevOps skills should be missing');
        
        // Check recommendations
        const recommendsCKA = res2.body.recommendations.some(c => c.name.includes('Kubernetes Administrator'));
        const recommendsDocker = res2.body.recommendations.some(c => c.name.includes('Docker Certified'));
        assert.ok(recommendsCKA || recommendsDocker, 'Should recommend CKA or Docker Associate certification');
        
        console.log('✅ TEST 2 PASSED: DevOps Engineer gap correctly mapped to CKA/Docker recommendations.');

        // TEST 3: Invalid target role validation
        console.log('POST /api/skills/gap-analysis (Invalid targetRole)');
        const res3 = await request(app)
            .post('/api/skills/gap-analysis')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({ targetRole: 'Artificial Intelligence Wizard' });

        assert.strictEqual(res3.status, 400, 'Invalid targetRole should be rejected');
        assert.strictEqual(res3.body.success, false);
        assert.ok(res3.body.message.includes('Invalid target role'), 'Error message should report invalid role choice list');

        console.log('✅ TEST 3 PASSED: Invalid target role was correctly rejected.');

        // TEST 4: Missing targetRole body key validation
        console.log('POST /api/skills/gap-analysis (Missing targetRole)');
        const res4 = await request(app)
            .post('/api/skills/gap-analysis')
            .set('Authorization', `Bearer ${studentToken}`)
            .send({});

        assert.strictEqual(res4.status, 400, 'Missing targetRole should be rejected');
        assert.strictEqual(res4.body.success, false);

        console.log('✅ TEST 4 PASSED: Missing targetRole parameter was correctly rejected.');

        // TEST 5: Access rejected if token is missing
        console.log('POST /api/skills/gap-analysis (Anonymous block)');
        const res5 = await request(app)
            .post('/api/skills/gap-analysis')
            .send({ targetRole: 'Software Engineer' });

        assert.strictEqual(res5.status, 401, 'Anonymous request must be blocked');

        console.log('✅ TEST 5 PASSED: Unauthorized requests are correctly blocked.');

        console.log('\n--------------------------------------------------');
        console.log('SKILL GAP TESTS: 5 PASSED, 0 FAILED');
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

runSkillGapTests();
