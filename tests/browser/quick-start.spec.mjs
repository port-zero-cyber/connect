import { test, expect } from "@playwright/test";

const shellURL = new URL("../../create/index.html", import.meta.url).href;

async function open(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);
    await expect(page).toHaveTitle("4o11o | Create Your Contact Card");
    return requests;
}

test("First-time entry presents the five-step landing-page journey without selecting disclosures", async ({ page }) => {
    const requests = await open(page);

    await expect(page.locator("#quick-start")).toBeVisible();
    await expect(page.locator("#quick-start .quick-start-steps li")).toHaveCount(5);
    await expect(page.locator("#personal-identity")).toHaveAttribute("open", "");
    await expect(page.locator("#displayName")).toBeVisible();
    await expect(page.locator("#contact-details")).not.toHaveAttribute("open", "");
    await expect(page.locator("#sharing-preferences")).not.toHaveAttribute("open", "");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await expect(page.locator("#publish-guide")).toContainText("GitHub Pages");
    await expect(page.locator("#more-tools > summary")).toHaveText("Advanced tools (optional)");
    await expect(page.locator("#more-tools")).not.toHaveAttribute("open", "");
    await expect(page.locator("#conference-open")).toBeHidden();
    await expect(page.locator("#profile-review-backup")).toBeHidden();
    await expect(page.locator("#private-profile")).toBeAttached();
    await expect(page.locator("#conference-presentation")).toBeAttached();

    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
    expect(await page.locator("[data-share-link]:checked").count()).toBe(0);
    expect(requests).toEqual([]);
});

test("Guided navigation opens canonical sections and selects only the requested artifact mode", async ({ page }) => {
    const requests = await open(page);

    await page.locator('[data-start-target="contact"]').click();
    await expect(page.locator("#contact-details")).toHaveAttribute("open", "");
    await expect(page.locator("#email")).toBeFocused();

    await page.locator('[data-start-target="sharing"]').click();
    await expect(page.locator("#sharing-preferences")).toHaveAttribute("open", "");
    await expect(page.locator("#sharing-preferences summary")).toBeFocused();

    await page.locator('[data-start-target="preview"]').click();
    await expect(page.locator("#sharing-preview-title")).toBeFocused();

    await page.locator('[data-start-target="export"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await expect(page.locator("#artifact-mode")).toBeFocused();
    await expect(page.locator("#artifact-review-button")).toBeDisabled();

    await page.locator('[data-start-target="publish"]').click();
    await expect(page.locator("#publish-title")).toBeFocused();

    await page.locator('[data-start-target="qr"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("landing");
    await expect(page.locator("#artifact-landing-url")).toBeFocused();
    await expect(page.locator("#artifact-review-button")).toBeDisabled();

    await page.locator('[data-start-target="name"]').click();
    await expect(page.locator("#displayName")).toBeFocused();
    expect(await page.locator("[data-share-field]:checked").count()).toBe(0);
    expect(await page.locator("[data-share-link]:checked").count()).toBe(0);
    expect(requests).toEqual([]);
});

test("Optional contact QR still requires review and works offline", async ({ page }) => {
    const requests = await open(page);

    await page.locator('[data-start-target="name"]').click();
    await page.locator("#displayName").fill("Simple Contact");

    await page.locator('[data-start-target="contact"]').click();
    await page.locator("#email").fill("simple@example.test");
    await page.locator("#telephone").fill("+1 555 010 2040");

    await page.locator('[data-start-target="sharing"]').click();
    await page.locator('[data-share-field="displayName"]').check();
    await page.locator('[data-share-field="email"]').check();
    await page.locator('[data-share-field="telephone"]').check();

    await page.locator('[data-start-target="export"]').click();
    await expect(page.locator("#artifact-mode")).toHaveValue("html");
    await page.locator("#artifact-mode").selectOption("contact");
    await expect(page.locator("#artifact-review-button")).toBeEnabled();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await expect(page.locator("#artifact-included")).toContainText("Simple Contact");
    await expect(page.locator("#artifact-included")).toContainText("simple@example.test");
    await expect(page.locator("#artifact-included")).toContainText("+1 555 010 2040");
    await expect(page.locator("#artifact-generate")).toBeDisabled();

    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-png")).toBeEnabled();
    await expect(page.locator("#artifact-qr-preview")).toBeVisible();
    expect(requests).toEqual([]);
});

test("Optional tools, private preview and reset remain available without duplicate controls", async ({ page }) => {
    await open(page);

    await expect(page.locator("#preview-title")).toHaveText("Your public landing page");
    await expect(page.locator("#private-preview-details")).not.toHaveAttribute("open", "");
    await expect(page.locator("#contact-preview")).toBeHidden();
    await page.locator("#private-preview-details summary").click();
    await expect(page.locator("#contact-preview")).toBeVisible();
    await expect(page.locator("#sharing-preview-title")).toHaveText("Public sharing preview");
    await expect(page.locator("#profile-import-file")).toHaveCount(1);
    await expect(page.locator("#conference-open")).toHaveCount(1);
    await expect(page.locator("#download-html")).toHaveCount(1);
    await expect(page.locator("#reset-builder")).toHaveCount(1);
    await expect(page.locator("#displayName")).toHaveCount(1);
    await expect(page.locator("#email")).toHaveCount(1);

    await page.locator("#displayName").fill("Reset Draft");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(page.locator("#displayName")).toBeEmpty();
    await expect(page.locator("#quick-start .quick-start-steps li")).toHaveCount(5);
});
