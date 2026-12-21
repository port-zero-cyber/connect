import { test, expect } from "@playwright/test";

const shellURL = new URL("../../create/index.html", import.meta.url).href;

async function openBuilder(page) {
    const requests = [];
    const errors = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);
    await expect(page.locator("#editor-status")).toContainText("Draft valid");

    return { requests, errors };
}

async function selectIdentity(page) {
    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");
    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();
}

async function addWebsite(page, label, url) {
    await page.locator("#professional-links summary").click();
    await page.getByLabel("Link 1 label", { exact: true }).fill(label);
    await page.getByLabel("Link 1 URL", { exact: true }).fill(url);
    await page.getByLabel("Share link 1", { exact: true }).check();
}

test("The public landing-page preview shows selected labeled, clickable website cards", async ({ page }) => {
    const audit = await openBuilder(page);
    await selectIdentity(page);
    await addWebsite(page, "GitHub Portfolio", "https://example.org/portfolio");

    const shared = page.locator("#sharing-preview");
    const privateDraft = page.locator("#contact-preview");
    const navigation = shared.getByRole("navigation", { name: "Shared website links" });
    const link = navigation.getByRole("link", { name: "GitHub Portfolio", exact: true });

    await expect(link).toHaveAttribute("href", "https://example.org/portfolio");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveCSS("display", "flex");
    await expect(shared).not.toContainText("https://example.org/portfolio");
    await expect(privateDraft).toContainText("https://example.org/portfolio");
    expect(audit.requests).toEqual([]);
    expect(audit.errors).toEqual([]);
});

test("Unselected links remain private and malicious-looking labels are inert", async ({ page }) => {
    const audit = await openBuilder(page);
    await selectIdentity(page);
    const label = "<img src=x onerror=alert(1)>";
    await addWebsite(page, label, "https://example.org/");

    const shared = page.locator("#sharing-preview");
    const navigation = shared.getByRole("navigation", { name: "Shared website links" });
    const link = navigation.getByRole("link", { name: label, exact: true });

    await expect(link).toHaveAttribute("href", "https://example.org/");
    await expect(shared.locator("img")).toHaveCount(0);
    await page.getByLabel("Share link 1", { exact: true }).uncheck();
    await expect(shared.getByRole("link", { name: label })).toHaveCount(0);
    await expect(shared).not.toContainText("example.org");
    expect(audit.requests).toEqual([]);
    expect(audit.errors).toEqual([]);
});

test("Invalid edits and confirmed reset revoke shared link cards without network traffic", async ({ page }) => {
    const audit = await openBuilder(page);
    await selectIdentity(page);
    await addWebsite(page, "Personal Website", "https://example.com/");

    const shared = page.locator("#sharing-preview");
    await expect(shared.getByRole("link", { name: "Personal Website" })).toHaveCount(1);

    await page.getByLabel("Link 1 URL", { exact: true }).fill("file:///private");
    await expect(shared.getByRole("link", { name: "Personal Website" })).toHaveCount(0);

    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.net/");
    await expect(shared.getByRole("link", { name: "Personal Website" }))
        .toHaveAttribute("href", "https://example.net/");

    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Reset builder", exact: true }).click();
    await expect(shared.getByRole("link", { name: "Personal Website" })).toHaveCount(0);
    expect(audit.requests).toEqual([]);
    expect(audit.errors).toEqual([]);
});
