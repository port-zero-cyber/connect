import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openPreview(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);
    await page.locator("#private-preview-details summary").click();

    await expect(page.getByRole("status")).toContainText("Draft valid");

    return requests;
}

test("Validated contact updates the private preview immediately", async ({ page }) => {
    const requests = await openPreview(page);
    const preview = page.locator("#contact-preview");

    await expect(preview).toContainText("Your contact card will appear here.");

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await expect(preview.getByRole("heading")).toHaveText("Alex Morgan");

    await page.locator("#professional-details summary").click();

    await page.getByLabel("Organization", { exact: true }).fill("Example Organization");

    await expect(preview).toContainText("Example Organization");

    await page.locator("#professional-links summary").click();

    await page.getByLabel("Link 1 label", { exact: true }).fill("Portfolio");
    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.com");

    await expect(preview).toContainText("Portfolio");
    await expect(preview).toContainText("https://example.com/");
    await expect(preview.locator("a")).toHaveCount(0);

    await page.getByRole("button", { name: "Remove link 1", exact: true }).click();

    await expect(preview).not.toContainText("https://example.com/");
    await expect(preview).toContainText("Alex Morgan");

    expect(requests).toEqual([]);
});

test("Invalid draft removes stale preview and correction restores it", async ({ page }) => {
    const requests = await openPreview(page);
    const preview = page.locator("#contact-preview");

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await expect(preview).toContainText("Alex Morgan");

    await page.locator("#contact-details summary").click();

    const email = page.getByLabel("Email address", { exact: true });

    await email.fill("invalid-email");

    await expect(preview).toContainText("Preview unavailable");
    await expect(preview).not.toContainText("Alex Morgan");

    await email.fill("alex@example.com");

    await expect(preview).toContainText("Alex Morgan");
    await expect(preview).toContainText("alex@example.com");

    expect(requests).toEqual([]);
});

test("Untrusted markup renders as inert text without remote resources", async ({ page }) => {
    const requests = await openPreview(page);
    const preview = page.locator("#contact-preview");

    const payload = '<img src="https://example.invalid/probe">';

    await page.getByLabel("Display name", { exact: true }).fill(payload);

    await expect(preview.getByRole("heading")).toHaveText(payload);

    await page.getByLabel("Biography", { exact: true }).fill("<script>synthetic</script>");

    await expect(preview).toContainText("<script>synthetic</script>");

    await expect(
        preview.locator("img, script, iframe, object, embed, a")
    ).toHaveCount(0);

    await expect(page.locator("#artifact-generate")).toBeDisabled();

    expect(requests).toEqual([]);
});
