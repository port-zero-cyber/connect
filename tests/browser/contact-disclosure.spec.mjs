import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openBuilder(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);

    await expect(page.getByRole("status")).toContainText("Draft valid");

    return requests;
}

async function selectedContact(page) {
    return page.evaluate(() =>
        globalThis.FollowDisclosure.getSelectedContact()
    );
}

test("Disclosure defaults to no selection and exposes only selected fields", async ({ page }) => {
    const requests = await openBuilder(page);

    const privatePreview = page.locator("#contact-preview");
    const sharingPreview = page.locator("#sharing-preview");

    await expect(page.locator("[data-share-field]")).toHaveCount(15);
    await expect(page.locator("[data-share-field]:checked")).toHaveCount(0);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#professional-details summary").click();
    await page.getByLabel("Organization", { exact: true }).fill("Private Organization");

    await page.locator("#contact-details summary").click();
    await page.getByLabel("Email address", { exact: true }).fill("alex@example.com");

    await expect(privatePreview).toContainText("Private Organization");
    await expect(sharingPreview).toContainText("No information selected");
    expect(await selectedContact(page)).toBeNull();

    await page.locator("#sharing-preferences summary").click();

    await page.getByLabel("Share display name", { exact: true }).check();
    await page.getByLabel("Share email address", { exact: true }).check();

    await expect(sharingPreview).toContainText("Alex Morgan");
    await expect(sharingPreview).toContainText("alex@example.com");
    await expect(sharingPreview).not.toContainText("Private Organization");

    const contact = await selectedContact(page);

    expect(contact.displayName).toBe("Alex Morgan");
    expect(contact.email).toBe("alex@example.com");
    expect(contact.organization).toBe("");

    await page.getByLabel("Share email address", { exact: true }).uncheck();

    await expect(sharingPreview).not.toContainText("alex@example.com");
    await expect(privatePreview).toContainText("alex@example.com");

    expect((await selectedContact(page)).email).toBe("");

    await page.getByLabel("Share display name", { exact: true }).uncheck();

    expect(await selectedContact(page)).toBeNull();
    expect(requests).toEqual([]);
});

test("Individual link selections survive unrelated removal but not slot reuse", async ({ page }) => {
    const requests = await openBuilder(page);
    const preview = page.locator("#sharing-preview");

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    await page.locator("#professional-links summary").click();

    await page.getByLabel("Link 1 label", { exact: true }).fill("Private Website");
    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.com");

    await page.getByRole("button", { name: "Add link", exact: true }).click();

    await page.getByLabel("Link 2 label", { exact: true }).fill("Public Portfolio");
    await page.getByLabel("Link 2 URL", { exact: true }).fill("https://example.org");

    await page.getByLabel("Share link 2", { exact: true }).check();

    await expect(preview.getByRole("link", { name: "Public Portfolio", exact: true }))
        .toHaveAttribute("href", "https://example.org/");
    await expect(preview).not.toContainText("https://example.org/");
    await expect(preview).not.toContainText("https://example.com/");

    expect((await selectedContact(page)).links).toHaveLength(1);

    await page.getByRole("button", { name: "Remove link 1", exact: true }).click();

    expect((await selectedContact(page)).links[0].label).toBe("Public Portfolio");

    await page.getByRole("button", { name: "Remove link 2", exact: true }).click();

    expect((await selectedContact(page)).links).toHaveLength(0);

    await page.getByRole("button", { name: "Add link", exact: true }).click();
    await page.getByRole("button", { name: "Add link", exact: true }).click();

    await page.getByLabel("Link 2 label", { exact: true }).fill("Replacement");
    await page.getByLabel("Link 2 URL", { exact: true }).fill("https://example.net");

    await expect(page.getByLabel("Share link 2", { exact: true })).not.toBeChecked();
    await expect(preview).not.toContainText("https://example.net/");

    expect((await selectedContact(page)).links).toHaveLength(0);
    expect(requests).toEqual([]);
});

test("Invalid drafts revoke the selected contact until corrected", async ({ page }) => {
    const requests = await openBuilder(page);
    const preview = page.locator("#sharing-preview");

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    expect((await selectedContact(page)).displayName).toBe("Alex Morgan");

    await page.locator("#contact-details summary").click();

    const email = page.getByLabel("Email address", { exact: true });

    await email.fill("invalid-email");

    expect(await selectedContact(page)).toBeNull();
    await expect(preview).not.toContainText("Alex Morgan");

    await email.fill("alex@example.com");

    expect((await selectedContact(page)).displayName).toBe("Alex Morgan");
    expect((await selectedContact(page)).email).toBe("");

    await expect(preview).not.toContainText("alex@example.com");

    await expect(page.locator("#artifact-generate")).toBeDisabled();

    expect(requests).toEqual([]);
});
