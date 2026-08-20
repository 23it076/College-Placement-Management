const { test, expect } = require('@playwright/test');

test.describe('CH-022 Real-Time Messaging Interface & Chat UI', () => {
    test('E2E Flow: User logs in, accesses /messages dashboard, views thread list, and exchanges messages', async ({ page }) => {
        // 1. Admin logs in
        await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
        await page.getByLabel('Email Address').fill('admin@college.edu');
        await page.getByLabel('Password').fill('adminpassword');
        await page.getByRole('button', { name: /Login|Sign In/ }).click();
        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        // 2. Navigate to Messages dashboard
        await page.goto('http://localhost:3000/messages', { waitUntil: 'networkidle' });
        await expect(page.locator('h2:has-text("Messages")')).toBeVisible();

        // 3. Verify Sidebar Search and New Conversation elements
        await expect(page.locator('input[placeholder="Search conversations..."]')).toBeVisible();
        await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();

        // 4. Open New Contact Selector Modal
        await page.getByRole('button', { name: 'New', exact: true }).click();
        await expect(page.locator('h3:has-text("Select Contact")')).toBeVisible();

        // Close modal
        await page.locator('button:has-text("Select Contact") + button, button:has(svg)').first().click({ force: true }).catch(() => {});
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);

        // 5. If conversation threads exist, click first thread and verify message thread view
        const threadButtons = page.locator('main div button');
        const count = await threadButtons.count();

        if (count > 0) {
            await threadButtons.first().click();
            await page.waitForTimeout(500);

            // Verify message composer input
            const messageInput = page.locator('input[placeholder="Type your message..."]');
            await expect(messageInput).toBeVisible();

            const testMessage = `E2E Test Message ${Date.now()}`;
            await messageInput.fill(testMessage);
            await page.getByRole('button', { name: 'Send' }).click();

            // Verify message appears in viewport
            await expect(page.locator(`text=${testMessage}`)).toBeVisible();
        }
    });
});
