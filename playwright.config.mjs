import { defineConfig } from "@playwright/test";

export default defineConfig({
    testDir: "./tests/browser",
    testMatch: "**/*.spec.mjs",
    fullyParallel: false,
    forbidOnly: true,
    retries: 0,
    workers: 1,
    timeout: 30000,
    reporter: "list",
    outputDir: "test-results",
    use: {
        headless: true,
        offline: true,
        serviceWorkers: "block",
        trace: "retain-on-failure",
        screenshot: "only-on-failure"
    },
    projects: [
        {
            name: "chromium",
            use: { browserName: "chromium" }
        },
        {
            name: "firefox",
            use: { browserName: "firefox" }
        },
        {
            name: "webkit",
            use: { browserName: "webkit" }
        }
    ]
});
