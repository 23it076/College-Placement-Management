const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './tests',
    timeout: 60000,
    use: {
        baseURL: 'http://localhost:3000',
        trace: 'on-first-retry',
    },
    webServer: [
        {
            command: 'npm --prefix backend start',
            port: 5000,
            timeout: 120000,
            reuseExistingServer: true,
        },
        {
            command: 'npm --prefix frontend run dev',
            port: 3000,
            timeout: 120000,
            reuseExistingServer: true,
        },
    ],
});
