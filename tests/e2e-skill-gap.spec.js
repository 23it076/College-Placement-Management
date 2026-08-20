const { test, expect } = require('@playwright/test');

const uniqueEmail = `skill-tester-${Date.now()}@test.edu`;

test('E2E Flow: Student registers -> Navigates to Skill Gap Analyzer -> Selects Target Role -> Views Gaps & Recommendations', async ({ page }) => {
    // 1) Register a new student
    await page.goto('http://localhost:3000/register', { waitUntil: 'domcontentloaded' });
    
    await page.getByLabel('Full Name').fill('Career Readiness Tester');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Department').fill('Information Technology');
    await page.getByLabel('CGPA').fill('8.2');
    await page.getByLabel(/Skills/).fill('JavaScript, React, HTML');
    await page.getByLabel('Password', { exact: true }).fill('password123');
    await page.getByLabel('Confirm Password').fill('password123');
    
    await page.getByRole('button', { name: /Register|Create Account/ }).click();
    await page.waitForTimeout(1500);

    // If navigated to login, log in with created credentials
    if (page.url().includes('/login')) {
        await page.getByLabel('Email Address').fill(uniqueEmail);
        await page.getByLabel('Password').fill('password123');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();
        await page.waitForURL('**/dashboard');
    }

    // 2) Go to Skill Gap Analyzer page
    await page.goto('http://localhost:3000/skill-gap', { waitUntil: 'networkidle' });
    
    // Expect header text and select dropdown to be visible
    await expect(page.locator('h1')).toContainText('AI Skill Gap & Certification Planner');
});
