/**
 * Assessment & Question Model Unit Test Suite for CH-004
 * Validates Question & Assessment schema rules, bounds checking, student security serialization,
 * model relationships, and Mongoose indexing.
 */

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';

const assert = require('assert');
const mongoose = require('mongoose');
const Student = require('./models/Student');
const Question = require('./models/Question');
const Assessment = require('./models/Assessment');

let testCreatorId = null;

async function setupData() {
    await mongoose.connect(process.env.MONGO_URI);
    await Question.deleteMany({ topic: 'GeneralTest' });
    await Assessment.deleteMany({ title: 'Test Assessment Suite' });

    let creator = await Student.findOne({ email: 'test_creator_ch004@college.edu' });
    if (!creator) {
        creator = await Student.create({
            name: 'Assessment Creator',
            email: 'test_creator_ch004@college.edu',
            password: 'password123',
            department: 'Computer Science',
            cgpa: 9.0,
            skills: ['Testing'],
            role: 'admin'
        });
    }
    testCreatorId = creator._id;
}

async function runModelTests() {
    console.log('\n==================================================');
    console.log('Running CH-004 Assessment & Question Model Tests');
    console.log('==================================================\n');

    let passed = 0;
    let failed = 0;

    await setupData();

    // Test 1: Valid Question Document Creation
    try {
        const q = await Question.create({
            questionText: 'What is the complexity of binary search?',
            options: ['O(N)', 'O(log N)', 'O(N^2)', 'O(1)'],
            correctOptionIndex: 1,
            explanation: 'Binary search halves the search space each step.',
            topic: 'Aptitude',
            difficulty: 'Easy',
            marks: 2,
            negativeMarks: 0.5,
            createdBy: testCreatorId,
        });

        assert.ok(q._id);
        assert.strictEqual(q.options.length, 4);
        assert.strictEqual(q.correctOptionIndex, 1);
        console.log('✅ TEST 1 PASSED: Valid Question document created successfully.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 1 FAILED:', err.message);
        failed++;
    }

    // Test 2: Invalid Question Rejection (Out of bounds correctOptionIndex & missing options)
    try {
        let invalidCaught = false;
        try {
            await Question.create({
                questionText: 'Invalid Question',
                options: ['Option A'], // Only 1 option (min 2 required)
                correctOptionIndex: 0,
                createdBy: testCreatorId,
            });
        } catch (e) {
            invalidCaught = true;
        }
        assert.strictEqual(invalidCaught, true, 'Expected failure for question with < 2 options');

        let boundsCaught = false;
        try {
            const badIndexQ = new Question({
                questionText: 'Out of bounds test',
                options: ['Option A', 'Option B'],
                correctOptionIndex: 5, // Out of bounds (length = 2)
                createdBy: testCreatorId,
            });
            await badIndexQ.validate();
        } catch (e) {
            boundsCaught = true;
        }
        assert.strictEqual(boundsCaught, true, 'Expected failure for correctOptionIndex out of bounds');

        console.log('✅ TEST 2 PASSED: Invalid Question documents correctly rejected by schema validation.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 2 FAILED:', err.message);
        failed++;
    }

    // Test 3: Student Security Serialization (toStudentJSON and toStudentArray)
    try {
        const q = new Question({
            questionText: 'Secret question?',
            options: ['Choice 1', 'Choice 2'],
            correctOptionIndex: 0,
            explanation: 'Secret answer explanation',
            createdBy: testCreatorId,
        });

        const safeObj = q.toStudentJSON();
        assert.strictEqual(safeObj.correctOptionIndex, undefined, 'toStudentJSON exposed correctOptionIndex!');
        assert.strictEqual(safeObj.explanation, undefined, 'toStudentJSON exposed explanation!');
        assert.strictEqual(safeObj.questionText, 'Secret question?');

        const arraySafe = Question.toStudentArray([q]);
        assert.strictEqual(arraySafe[0].correctOptionIndex, undefined);
        assert.strictEqual(arraySafe[0].explanation, undefined);

        console.log('✅ TEST 3 PASSED: Student security serialization safely hides answer keys and explanations.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 3 FAILED:', err.message);
        failed++;
    }

    // Test 4: Valid Assessment Document Creation
    try {
        const q1 = await Question.create({
            questionText: 'Sample Q1',
            options: ['A', 'B'],
            correctOptionIndex: 0,
            createdBy: testCreatorId,
        });

        const now = new Date();
        const future = new Date(now.getTime() + 3600000);

        const assessment = await Assessment.create({
            title: 'Test Assessment Suite',
            description: 'Midterm aptitude test',
            type: 'official_exam',
            questions: [q1._id],
            createdBy: testCreatorId,
            durationMinutes: 60,
            totalMarks: 50,
            passingMarks: 20,
            negativeMarkingRate: 0.25,
            schedule: {
                startTime: now,
                endTime: future,
            },
            eligibility: {
                branches: ['Computer Science'],
                minCgpa: 7.5,
                maxBacklogs: 0,
            },
            isPublished: true,
        });

        assert.ok(assessment._id);
        assert.strictEqual(assessment.questions.length, 1);
        assert.strictEqual(assessment.negativeMarkingRate, 0.25);
        console.log('✅ TEST 4 PASSED: Valid Assessment document created successfully.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 4 FAILED:', err.message);
        failed++;
    }

    // Test 5: Invalid Assessment Rejection (endTime <= startTime & negative duration)
    try {
        let invalidDurationCaught = false;
        try {
            await Assessment.create({
                title: 'Bad Assessment',
                durationMinutes: -10, // Must be >= 1
                createdBy: testCreatorId,
            });
        } catch (e) {
            invalidDurationCaught = true;
        }
        assert.strictEqual(invalidDurationCaught, true, 'Expected failure for negative duration');

        let invalidScheduleCaught = false;
        try {
            const startTime = new Date();
            const endTime = new Date(startTime.getTime() - 1000); // End before start
            const badSchedule = new Assessment({
                title: 'Bad Schedule Assessment',
                durationMinutes: 30,
                createdBy: testCreatorId,
                schedule: { startTime, endTime },
            });
            await badSchedule.validate();
        } catch (e) {
            invalidScheduleCaught = true;
        }
        assert.strictEqual(invalidScheduleCaught, true, 'Expected failure for schedule endTime <= startTime');

        console.log('✅ TEST 5 PASSED: Invalid Assessment documents correctly rejected by schema validation.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 5 FAILED:', err.message);
        failed++;
    }

    // Test 6: Assessment-Question Population Relationship
    try {
        const found = await Assessment.findOne({ title: 'Test Assessment Suite' }).populate('questions');
        assert.ok(found);
        assert.strictEqual(found.questions.length, 1);
        assert.strictEqual(found.questions[0].questionText, 'Sample Q1');
        console.log('✅ TEST 6 PASSED: Assessment-Question Mongoose populate relationship verified.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 6 FAILED:', err.message);
        failed++;
    }

    // Test 7: Index Verification on Schemas
    try {
        const qIndexes = Question.schema.indexes();
        const aIndexes = Assessment.schema.indexes();

        assert.ok(qIndexes.length > 0, 'Question schema missing indexes');
        assert.ok(aIndexes.length > 0, 'Assessment schema missing indexes');
        console.log('✅ TEST 7 PASSED: Mongoose index configurations verified on Question and Assessment schemas.');
        passed++;
    } catch (err) {
        console.error('❌ TEST 7 FAILED:', err.message);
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

runModelTests();
