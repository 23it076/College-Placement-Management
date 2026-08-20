const { test, expect } = require('@playwright/test');

test.describe('CH-026 Comprehensive E2E Full Workflow Test Suite', () => {

    test('Workflow 1: Student Onboarding, Resume Analyzer, and Skill Gap Analysis', async ({ page }) => {
        const timestamp = Date.now();
        const studentEmail = `full-workflow-student-${timestamp}@test.edu`;

        // 1. Student Registration
        await page.goto('http://localhost:3000/register', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Full Name').fill(`Student Workflow ${timestamp}`);
        await page.getByLabel('Email Address').fill(studentEmail);
        await page.getByLabel('Department').fill('Computer Science');
        await page.getByLabel('CGPA').fill('8.5');
        await page.getByLabel(/Skills/).fill('React, Node.js, JavaScript');
        await page.getByLabel('Password', { exact: true }).fill('password123');
        await page.getByLabel('Confirm Password').fill('password123');
        await page.getByRole('button', { name: /Register|Create Account/ }).click();

        await page.waitForTimeout(1500);

        if (page.url().includes('/login')) {
            await page.getByLabel('Email Address').fill(studentEmail);
            await page.getByLabel('Password').fill('password123');
            await page.getByRole('button', { name: /Login|Sign In/ }).click();
            await page.waitForURL('**/dashboard');
        }

        await expect(page.locator('text=Welcome')).toBeVisible();

        // 2. Navigate to Resume Analyzer
        await page.goto('http://localhost:3000/resume-analyzer', { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toContainText('AI Resume Analyzer');
        await expect(page.locator('text=ATS Compliance Score')).toBeVisible();

        // 3. Navigate to Skill Gap Analyzer
        await page.goto('http://localhost:3000/skill-gap', { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toContainText('AI Skill Gap & Certification Planner');
    });

    test('Workflow 2: Admin Login, Dashboard Navigation, and Performance Analytics', async ({ page }) => {
        // 1. Admin Login
        await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Email Address').fill('admin@college.edu');
        await page.getByLabel('Password').fill('adminpassword');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();

        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        // 2. Navigate to Analytics Dashboard
        await page.goto('http://localhost:3000/analytics', { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toContainText('Performance & Placement Analytics');
        await expect(page.locator('text=College Overview')).toBeVisible();
        await expect(page.locator('h3:has-text("Departmental Placement Rate")')).toBeVisible();
    });

    test('Workflow 3: Admin Broadcast Announcement & Targeted Distribution', async ({ page }) => {
        const title = `Master Drive Announcement ${Date.now()}`;

        // 1. Admin Login
        await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Email Address').fill('admin@college.edu');
        await page.getByLabel('Password').fill('adminpassword');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();
        await page.waitForURL('**/dashboard');

        // 2. Navigate to Announcements
        await page.goto('http://localhost:3000/announcements', { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toContainText('Announcements Control Center');

        // 3. Open Create Broadcast Modal
        await page.getByRole('button', { name: 'Publish Broadcast' }).click();
        await page.waitForSelector('#announcement-title');

        await page.locator('#announcement-title').fill(title);
        await page.locator('#announcement-priority').selectOption('High');
        await page.locator('#announcement-content').fill('Master E2E full workflow test announcement content.');
        await page.locator('#submit-announcement-btn').click();
        await page.waitForTimeout(1000);

        // Assert title appears in feed
        await expect(page.locator(`text=${title}`)).toBeVisible();
    });

    test('Workflow 4: Real-Time Messaging Interface & Chat Thread', async ({ page }) => {
        // 1. Admin Login
        await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Email Address').fill('admin@college.edu');
        await page.getByLabel('Password').fill('adminpassword');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();
        await page.waitForURL('**/dashboard');

        // 2. Navigate to Messages
        await page.goto('http://localhost:3000/messages', { waitUntil: 'networkidle' });
        await expect(page.locator('h2:has-text("Messages")')).toBeVisible();
        await expect(page.locator('input[placeholder="Search conversations..."]')).toBeVisible();
    });
});
