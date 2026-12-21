import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const builder = new URL("../../create/index.html", import.meta.url).href;

async function open(page) {
    const requests = [];
    const errors = [];
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(builder);
    return { requests, errors };
}

test("Landing-page guide makes HTML the primary reviewed output without automatically sharing", async ({ page }) => {
    const observed = await open(page);
    await page.locator('[data-start-target="export"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator('#artifact-mode option[value="html"]')).toHaveText("Landing Page (HTML)");
    await expect(page.locator("#artifact-review-note")).toContainText("HTML landing page");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await expect(page.locator("#download-html")).toBeDisabled();
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-output")).toBeHidden();
    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
    expect(await page.locator("[data-share-link]:checked").count()).toBe(0);
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Guided HTML download and published page QR remain manually authorized and offline", async ({ page }) => {
    const observed = await open(page);
    await page.locator('[data-start-target="name"]').click();
    await page.locator("#displayName").fill("Synthetic Example");
    await page.locator("#biography").fill("Synthetic public biography");
    await page.locator("#professional-links summary").click();
    await page.getByLabel("Link 1 label", { exact: true }).fill("Example portfolio");
    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.org/portfolio");
    await page.getByLabel("Share link 1", { exact: true }).check();
    await page.locator('[data-start-target="sharing"]').click();
    await page.getByLabel("Share display name", { exact: true }).check();
    await page.getByLabel("Share biography", { exact: true }).check();
    await page.locator('[data-start-target="preview"]').click();
    await expect(page.locator("#sharing-preview")).toContainText("Synthetic public biography");
    await expect(page.locator("#sharing-preview a.preview-link-card")).toContainText("Example portfolio");
    await page.locator('[data-start-target="export"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator("#artifact-review-button")).toBeEnabled();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review-note")).toContainText("chosen card appearance");
    await expect(page.locator("#artifact-review-note")).not.toContainText("not included in QR or VCF");
    await expect(page.locator("#artifact-generate")).toHaveText("Prepare landing page");
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
    await expect(page.locator("#download-html")).toHaveText("Download landing page");
    const event = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const download = await event;
    expect(await download.failure()).toBeNull();
    const html = (await readFile(await download.path())).toString("utf8");
    expect(html).toContain("Synthetic public biography");
    expect(html).toContain("Example portfolio");
    expect(html).toContain("https://example.org/portfolio");

    await page.locator('[data-start-target="publish"]').click();
    await expect(page.locator("#publish-guide")).toContainText("index.html");
    await page.locator('[data-start-target="qr"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("landing");
    await expect(page.locator("#artifact-output")).toBeHidden();
    await page.locator("#artifact-landing-url").fill("https://example.org/landing/");
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-included")).toContainText("https://example.org/landing/");
    await expect(page.locator("#artifact-review-note")).toContainText("only the reviewed published HTTPS address");
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-png")).toBeEnabled();
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Publishing instructions require a manual host and offer no automatic-upload path", async ({ page }) => {
    const observed = await open(page);
    await page.locator('[data-start-target="publish"]').click();
    await expect(page.locator("#publish-title")).toBeFocused();
    await expect(page.locator("#publish-guide")).toContainText("GitHub Pages");
    await expect(page.locator("#publish-guide")).toContainText("public");
    await expect(page.locator("#publish-guide button")).toHaveCount(0);
    await expect(page.locator("#publish-guide input")).toHaveCount(0);
    await expect(page.locator("#artifact-mode option[value=contact]")).toHaveCount(1);
    await expect(page.locator("#artifact-mode option[value=website]")).toHaveCount(1);
    await expect(page.locator("#artifact-mode option[value=vcf]")).toHaveCount(1);
    await expect(page.locator("#profile-import-file")).toHaveCount(1);
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});
