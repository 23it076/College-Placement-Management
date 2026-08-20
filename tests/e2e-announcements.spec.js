const { test, expect } = require('@playwright/test');

const uniqueEmail = `ann-student-${Date.now()}@test.edu`;
const announcementTitle = `Test Announcement: IT Career Drive ${Date.now()}`;

test('E2E Flow: Admin publishes targeted announcement -> Student receives and marks as read', async ({ page }) => {
    // 1) Admin logs in
    await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Email Address').fill('admin@college.edu');
    await page.getByLabel('Password').fill('adminpassword');
    await page.getByRole('button', { name: /Login|Sign In/ }).click();
    await page.waitForURL('**/dashboard');
    await page.waitForTimeout(1000);

    // 2) Admin navigates to Announcements Control Center
    await page.goto('http://localhost:3000/announcements', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Announcements Control Center');

    // 3) Admin opens creation modal and publishes a targeted announcement
    await page.getByRole('button', { name: 'Publish Broadcast' }).click();
    await page.waitForSelector('#announcement-title');

    await page.locator('#announcement-title').fill(announcementTitle);
    await page.locator('#announcement-priority').selectOption('High');
    await page.locator('#announcement-content').fill('This is a high-priority announcement targeted for IT department students only.');
    
    // Check "Information Technology" target branch checkbox
    await page.locator('label:has-text("Information Technology") input[type="checkbox"]').check();

    // Set batch and CGPA filters
    await page.locator('#announcement-batch').fill('2026');
    await page.locator('#announcement-cgpa').fill('8.0');

    // Submit
    await page.locator('#submit-announcement-btn').click();
    await page.waitForTimeout(1000);

    // Assert it appears in Admin list
    await expect(page.locator(`text=${announcementTitle}`)).toBeVisible();

    // 4) Log out by clearing storage and navigating back
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:3000/login');
    await page.waitForTimeout(1000);

    // 5) Register an eligible IT student (Information Technology, CGPA 8.5)
    await page.goto('http://localhost:3000/register', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Full Name').fill('Targeted IT Student');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Department').fill('Information Technology');
    await page.getByLabel('CGPA').fill('8.5');
    await page.getByLabel(/Skills/).fill('JavaScript, Java');
    await page.getByLabel('Password', { exact: true }).fill('password123');
    await page.getByLabel('Confirm Password').fill('password123');
    await page.getByRole('button', { name: /Register|Creating/ }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // 6) Student navigates to Announcements feed
    await page.goto('http://localhost:3000/announcements', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('College Broadcast Feed');

    // 7) Assert targeted announcement is visible
    const targetCard = page.locator(`.relative:has(h3:has-text("${announcementTitle}"))`);
    await expect(targetCard).toBeVisible();
    await expect(targetCard.getByText('High', { exact: true })).toBeVisible();

    // 8) Mark as read and assert badge changes
    await targetCard.getByRole('button', { name: 'Mark as Read' }).click();
    await page.waitForTimeout(500);
    await expect(targetCard.getByText('Read', { exact: true })).toBeVisible();

    console.log('✅ E2E TEST PASSED: Admin published announcement and student received and marked it as read.');
});
