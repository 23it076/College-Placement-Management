const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const uniqueEmail = `analyzer-student-${Date.now()}@test.edu`;
const testPdfPath = path.join(__dirname, 'test_e2e_resume.pdf');

// Helper to write a valid minimal PDF with specific text contents
function createTestPdf(filePath, text) {
    const streamContent = `BT /F1 3 Tf 72 712 Td (${text}) Tj ET`;
    
    const obj1 = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
    const obj2 = `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`;
    const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
    const obj4 = `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;
    const obj5 = `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`;
    
    const header = `%PDF-1.4\n`;
    const offset1 = header.length;
    const offset2 = offset1 + obj1.length;
    const offset3 = offset2 + obj2.length;
    const offset4 = offset3 + obj3.length;
    const offset5 = offset4 + obj4.length;
    const xrefOffset = offset5 + obj5.length;
    
    const pad = (num, size) => ('0000000000' + num).slice(-size);
    
    const xref = `xref\n0 6\n` +
                 `0000000000 65535 f\n` +
                 `${pad(offset1, 10)} 00000 n\n` +
                 `${pad(offset2, 10)} 00000 n\n` +
                 `${pad(offset3, 10)} 00000 n\n` +
                 `${pad(offset4, 10)} 00000 n\n` +
                 `${pad(offset5, 10)} 00000 n\n`;
                 
    const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    
    const pdfContent = header + obj1 + obj2 + obj3 + obj4 + obj5 + xref + trailer;
    fs.writeFileSync(filePath, pdfContent, 'binary');
}

test.beforeAll(async () => {
    createTestPdf(
        testPdfPath, 
        'Education: Bachelor of Science in CSE. Skills: JavaScript, React, Node.js, HTML, CSS. Projects: Developed dynamic placement applications. Experience: Software Developer Intern.'
    );
});

test.afterAll(async () => {
    if (fs.existsSync(testPdfPath)) {
        try {
            fs.unlinkSync(testPdfPath);
        } catch (e) {}
    }
});

test('E2E Flow: Student registers -> Navigates to Resume Analyzer -> Uploads PDF -> Views ATS Scores', async ({ page }) => {
    // 1) Signup first
    await page.goto('http://localhost:3000/register', { waitUntil: 'domcontentloaded' });
    
    await page.getByLabel('Full Name').fill('ATS Tester');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Department').fill('Computer Science');
    await page.getByLabel('CGPA').fill('9.0');
    await page.getByLabel(/Skills/).fill('JavaScript, React');
    await page.getByLabel('Password', { exact: true }).fill('password123');
    await page.getByLabel('Confirm Password').fill('password123');
    
    await page.getByRole('button', { name: /Register|Creating/ }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Verify token exists in localStorage (registration was successful)
    const hasUser = await page.evaluate(() => {
        try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            return !!u?.token;
        } catch (_) {
            return false;
        }
    });
    expect(hasUser).toBe(true);

    // 2) Go to Resume Analyzer page
    await page.goto('http://localhost:3000/resume-analyzer', { waitUntil: 'networkidle' });
    
    // Expect header text to be visible
    await expect(page.locator('h1')).toContainText('AI Resume Insights');
    await expect(page.locator('text=Upload your resume to begin')).toBeVisible();

    // 3) Upload PDF File
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.click('text=Browse PDF File');
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(testPdfPath);

    // Wait for the loading animation steps to appear, then finish
    await expect(page.locator('text=Analyzing Your Resume')).toBeVisible();
    await page.waitForLoadState('networkidle');
    
    // 4) Verify ATS score dashboard rendering
    // Score gauge text should contain percentages (e.g. 50% or 100%)
    await expect(page.locator('text=ATS Overall Score')).toBeVisible();
    await expect(page.locator('text=FORMATTING')).toBeVisible();
    await expect(page.locator('text=SKILL MATCH')).toBeVisible();
    await expect(page.locator('text=ATS Actionable Compliance Tips')).toBeVisible();
    await expect(page.locator('text=Key Strengths')).toBeVisible();
    
    // Skills pills should render
    await expect(page.locator('text=Extracted Skill Keywords')).toBeVisible();
    await expect(page.locator('text=React')).toBeVisible();
    await expect(page.locator('text=JavaScript')).toBeVisible();

    console.log('✅ E2E TEST PASSED: Successfully registered, navigated, uploaded, and visualized resume scores.');
});
