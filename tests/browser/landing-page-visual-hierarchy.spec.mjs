import { test, expect } from "@playwright/test";

const url = new URL("../../create/index.html", import.meta.url).href;

async function open(page) {
    const requests = [];
    const errors = [];
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) requests.push(request.url());
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(url);
    return { requests, errors };
}

test("Landing page HTML is selected by default with no disclosures or grants", async ({ page }) => {
    const observed = await open(page);
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await expect(page.locator("#download-html")).toBeDisabled();
    await expect(page.locator("#artifact-output")).toBeHidden();
    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
    expect(await page.locator("[data-share-link]:checked").count()).toBe(0);
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Public preview leads; optional private preview is collapsed until requested", async ({ page }) => {
    const observed = await open(page);
    await expect(page.locator("#preview-title")).toHaveText("Your public landing page");
    await expect(page.locator("#sharing-preview")).toBeVisible();
    await expect(page.locator("#private-preview-details")).not.toHaveAttribute("open", "");
    await expect(page.locator("#contact-preview")).toBeHidden();
    const publicBeforePrivate = await page.evaluate(() => {
        const shared = globalThis.document.getElementById("sharing-preview");
        const privateDetails = globalThis.document.getElementById("private-preview-details");
        return Boolean(shared.compareDocumentPosition(privateDetails) &
            globalThis.Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(publicBeforePrivate).toBe(true);

    await page.locator("#displayName").fill("Synthetic card");
    await page.locator("#biography").fill("SYNTHETIC_PRIVATE_NOT_SHARED");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
    await expect(page.locator("#sharing-preview")).toContainText("Synthetic card");
    await expect(page.locator("#sharing-preview")).not.toContainText("SYNTHETIC_PRIVATE_NOT_SHARED");
    await page.locator("#private-preview-details summary").click();
    await expect(page.locator("#contact-preview")).toBeVisible();
    await expect(page.locator("#contact-preview")).toContainText("SYNTHETIC_PRIVATE_NOT_SHARED");
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Reset restores HTML default and revokes any prior review", async ({ page }) => {
    await open(page);
    await page.locator("#artifact-mode").selectOption("contact");
    await page.locator("#displayName").fill("Synthetic card");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
});