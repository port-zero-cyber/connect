import { test, expect } from "@playwright/test";

const shellURL = new URL("../../create/index.html", import.meta.url).href;

async function openOffline(page) {
    const requests = [];
    const errors = [];
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) requests.push(request.url());
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);
    return { requests, errors };
}

async function assertFullWidth(page) {
    const row = page.locator("#artifact-landing-row");
    const input = page.locator("#artifact-landing-url");
    const label = page.locator('label[for="artifact-landing-url"]');

    await expect(row).toBeVisible();
    await expect(input).toBeVisible();
    await expect(input).toBeEnabled();
    await expect(input).toBeFocused();
    await expect(label).toBeVisible();
    await expect(label).toBeInViewport();
    await expect(label).toHaveText("Enter your published landing-page URL");
    await expect(page.locator("#artifact-landing-intro")).toContainText(
        "First publish your downloaded HTML"
    );
    await expect(input).toHaveAttribute(
        "aria-describedby", "artifact-landing-intro artifact-landing-help"
    );

    const rowBox = await row.boundingBox();
    const inputBox = await input.boundingBox();
    expect(rowBox).not.toBeNull();
    expect(inputBox).not.toBeNull();
    expect(inputBox.width).toBeGreaterThan(rowBox.width * 0.84);
    expect(inputBox.height).toBeGreaterThanOrEqual(48);
}

test("Step 5 navigation reveals the full-width published URL field with an explicit label", async ({ page }) => {
    const { requests, errors } = await openOffline(page);
    await expect(page.locator("#artifact-landing-row")).toBeHidden();
    await page.locator('[data-start-target="qr"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("landing");
    await assertFullWidth(page);
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await page.locator("#artifact-landing-url").fill("https://example.org/my-card/");
    await expect(page.locator("#artifact-review-button")).toBeEnabled();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-included")).toContainText("https://example.org/my-card/");
    await expect(page.locator("#artifact-excluded")).toContainText("Contact details");
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
});

test("Step 5 URL remains legible and without horizontal overflow on a phone viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { requests, errors } = await openOffline(page);
    await page.locator('[data-start-target="qr"]').click();
    await assertFullWidth(page);
    const horizontalOverflow = await page.evaluate(() =>
        globalThis.document.documentElement.scrollWidth > globalThis.document.documentElement.clientWidth + 1
    );
    expect(horizontalOverflow).toBe(false);
    await page.locator("#artifact-landing-url").fill("not-a-valid-url");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
});
