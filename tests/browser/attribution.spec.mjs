import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const app = new URL("../../create/index.html", import.meta.url).href;
const destination = "https://port-zero-cyber.github.io/connect/create/";
const seen = new WeakMap();

test.describe.configure({ timeout: 100000 });

test.beforeEach(async ({ page }) => {
    const requests = [];
    seen.set(page, requests);
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) requests.push(request.url());
    });
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(app);
    await page.locator("#displayName").fill("Example Professional");
    await page.locator("#sharing-preferences > summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();
    await page.locator("#appearance-themes > summary").click();
});

test.afterEach(async ({ page }) => {
    expect(seen.get(page)).toEqual([]);
});

async function generate(page) {
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
}

test("Default attribution is linked, user-removable, reviewed and authorization-bound", async ({ page }) => {
    const checkbox = page.locator("#attribution-enabled");
    const footer = page.locator("#sharing-preview .preview-attribution");
    await expect(checkbox).toBeChecked();
    await expect(footer).toHaveText("Created using 4o11o.");
    await expect(footer.locator("a")).toHaveAttribute("href", destination);
    await expect(page.locator("#contact-preview .preview-attribution")).toHaveCount(0);

    await generate(page);
    await expect(page.locator("#artifact-included")).toContainText("Landing page attribution");
    await checkbox.uncheck();
    await expect(footer).toHaveCount(0);
    await expect(page.locator("#download-html")).toBeHidden();
    await expect(page.locator("#artifact-review")).toBeHidden();
    await generate(page);
    await expect(page.locator("#artifact-excluded")).toContainText("Landing page attribution (disabled)");

    const started = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const downloaded = await started;
    const stream = await downloaded.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const html = Buffer.concat(chunks).toString("utf8");
    expect(html).not.toContain('class="attribution"');
    expect(html).not.toMatch(/<script\b/i);

    await checkbox.check();
    await expect(footer.locator("a")).toHaveAttribute("href", destination);
    await expect(page.locator("#download-html")).toBeHidden();
    await generate(page);
    const download2 = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const second = await download2;
    const path = downloaded.suggestedFilename();
    // File-reading assertion uses the actual downloaded bytes, never a network fetch.
    const file = await second.path();
    expect((await readFile(file, "utf8"))).toContain('href="https://port-zero-cyber.github.io/connect/create/"');
    expect(path.endsWith(".html")).toBe(true);
});

test("Private profile backup round-trips attribution without changing legacy version", async ({ page }, testInfo) => {
    const checkbox = page.locator("#attribution-enabled");
    await checkbox.uncheck();
    await page.locator("#more-tools > summary").click();
    await page.locator("#profile-review-backup").click();
    await expect(page.locator("#profile-backup-details")).toContainText("Landing page attribution");
    await page.locator("#profile-backup-acknowledge").check();
    const started = page.waitForEvent("download");
    await page.locator("#profile-download").click();
    const backup = await started;
    const path = testInfo.outputPath("optional-attribution-profile.json");
    await backup.saveAs(path);
    const data = JSON.parse(await readFile(path, "utf8"));
    expect(data.version).toBe(1);
    expect(data.attribution).toEqual({ enabled: false });

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(checkbox).toBeChecked();
    await page.locator("#profile-import-file").setInputFiles(path);
    await expect(page.locator("#profile-import-confirm")).toBeEnabled();
    await page.locator("#profile-import-confirm").click();
    await expect(checkbox).not.toBeChecked();
    await expect(page.locator("#sharing-preview .preview-attribution")).toHaveCount(0);
});
