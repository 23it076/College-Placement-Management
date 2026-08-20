const { test, expect } = require('@playwright/test');

test.describe('CH-024 College & HR Analytics Dashboards UI', () => {
    test('E2E Flow: Admin logs in, navigates to /analytics, views college overview KPIs and Recharts charts', async ({ page }) => {
        // 1. Admin logs in
        await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Email Address').fill('admin@college.edu');
        await page.getByLabel('Password').fill('adminpassword');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();
        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        // 2. Navigate to Analytics dashboard
        await page.goto('http://localhost:3000/analytics', { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toContainText('Performance & Placement Analytics');

        // 3. Verify College Overview Tab
        await expect(page.locator('text=Total Students')).toBeVisible();
        await expect(page.locator('text=Overall Placement Rate')).toBeVisible();
        await expect(page.locator('h3:has-text("Departmental Placement Rate")')).toBeVisible();

        // 4. Switch tabs to Student Readiness
        await page.getByRole('button', { name: 'Student Readiness' }).click();
        await page.waitForTimeout(500);
        await expect(page.locator('text=Readiness Index')).toBeVisible();
        await expect(page.locator('text=Competency Radar Breakdown')).toBeVisible();
    });
});
