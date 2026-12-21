import { test, expect } from "@playwright/test";

const builder = new URL("../../create/index.html", import.meta.url).href;

async function open(page) {
    const requests = [];
    const errors = [];
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) requests.push(request.url());
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(builder);
    return { requests, errors };
}

test("Advanced tools are collapsed without duplicating or deleting functionality", async ({ page }) => {
    const observed = await open(page);
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator("#more-tools > summary")).toBeVisible();
    await expect(page.locator("#more-tools")).not.toHaveAttribute("open", "");
    await expect(page.locator("#conference-open")).toBeHidden();
    await expect(page.locator("#profile-review-backup")).toBeHidden();
    await expect(page.locator("#profile-import-file")).toHaveCount(1);
    await expect(page.locator("#download-html")).toHaveCount(1);
    await expect(page.locator("#sharing-preview")).toBeVisible();
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#conference-open")).toBeVisible();
    await expect(page.locator("#profile-review-backup")).toBeVisible();
    await expect(page.locator("#profile-import-file")).toBeVisible();
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#conference-open")).toBeHidden();
    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
    expect(await page.locator("[data-share-link]:checked").count()).toBe(0);
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Primary HTML and Landing QR choices lead, while alternative modes remain selectable", async ({ page }) => {
    const observed = await open(page);
    const values = await page.locator("#artifact-mode > option").evaluateAll(
        items => items.map(item => item.value)
    );
    expect(values).toEqual(["html", "landing"]);
    const alternatives = await page.locator("#artifact-mode > optgroup > option").evaluateAll(
        items => items.map(item => item.value)
    );
    expect(alternatives).toEqual(["contact", "website", "vcf"]);
    await expect(page.locator("#artifact-mode optgroup")).toHaveAttribute(
        "label", "Other formats (optional)"
    );
    for (const value of ["contact", "website", "vcf", "html", "landing"]) {
        await page.locator("#artifact-mode").selectOption(value);
        await expect(page.locator("#artifact-mode")).toHaveValue(value);
        await expect(page.locator("#artifact-generate")).toBeDisabled();
    }
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Optional panel toggle does not approve contact sharing or invalidate a reviewed HTML artifact", async ({ page }) => {
    const observed = await open(page);
    await page.locator("#displayName").fill("Synthetic Landing Page");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    const phaseBefore = await page.evaluate(() => globalThis.FollowArtifactController.getState().phase);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await page.locator("#more-tools > summary").click();
    const phaseAfter = await page.evaluate(() => globalThis.FollowArtifactController.getState().phase);
    expect(phaseAfter).toBe(phaseBefore);
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});