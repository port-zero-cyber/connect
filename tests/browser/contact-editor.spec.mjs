import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openEditor(page) {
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

async function readContact(page) {
    return page.evaluate(() =>
        globalThis.FollowContactEditor.getValidatedContact()
    );
}

test("Accessible contact fields update the local validated model", async ({ page }) => {
    const requests = await openEditor(page);

    await expect(page.locator("[data-contact-field]")).toHaveCount(15);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#professional-details summary").click();
    await page.getByLabel("Organization", { exact: true }).fill("Example Organization");

    await page.locator("#contact-details summary").click();
    await page.getByLabel("Email address", { exact: true }).fill("alex@example.com");

    const contact = await readContact(page);

    expect(contact.displayName).toBe("Alex Morgan");
    expect(contact.organization).toBe("Example Organization");
    expect(contact.email).toBe("alex@example.com");
    expect(contact.telephone).toBe("");

    expect(requests).toEqual([]);
});

test("Invalid input retains draft and invalidates normalized state", async ({ page }) => {
    const requests = await openEditor(page);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#contact-details summary").click();

    const email = page.getByLabel("Email address", { exact: true });

    await email.fill("invalid-email");

    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#email-error")).toHaveText(
        "email: Enter an email address such as name@example.com."
    );
    await expect(page.getByRole("status")).toContainText("Correct the highlighted fields");

    expect(await readContact(page)).toBeNull();

    await expect(page.getByLabel("Display name", { exact: true })).toHaveValue("Alex Morgan");

    await email.fill("alex@example.com");

    await expect(email).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#email-error")).toBeEmpty();

    const telephone = page.getByLabel("Telephone", { exact: true });

    await telephone.fill("letters");
    await expect(telephone).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#telephone-error")).toHaveText(
        "telephone: Enter a telephone number using digits, optionally " +
        "with +, spaces, parentheses, periods or hyphens. " +
        "Example: +1 (555) 010-2040."
    );

    await telephone.fill("+1 (555) 010-2040");
    await expect(telephone).toHaveAttribute("aria-invalid", "false");
    await expect(page.locator("#telephone-error")).toBeEmpty();

    expect((await readContact(page)).displayName).toBe("Alex Morgan");

    expect(requests).toEqual([]);
});

test("Website links are validated locally and can be removed", async ({ page }) => {
    const requests = await openEditor(page);

    await page.locator("#professional-links summary").click();

    await page.getByLabel("Link 1 label", { exact: true }).fill("Website");

    const url = page.getByLabel("Link 1 URL", { exact: true });

    await url.fill("file:///example");

    await expect(url).toHaveAttribute("aria-invalid", "true");
    expect(await readContact(page)).toBeNull();

    await url.fill("https://example.com");

    expect((await readContact(page)).links[0].url).toBe("https://example.com/");

    await page.getByRole("button", { name: "Add link", exact: true }).click();

    await expect(page.getByLabel("Link 2 label", { exact: true })).toBeFocused();

    await page.getByLabel("Link 2 label", { exact: true }).fill("Portfolio");
    await page.getByLabel("Link 2 URL", { exact: true }).fill("https://example.org");

    expect((await readContact(page)).links).toHaveLength(2);

    await page.getByRole("button", { name: "Remove link 1", exact: true }).click();

    expect((await readContact(page)).links).toHaveLength(1);
    expect((await readContact(page)).links[0].label).toBe("Portfolio");

    expect(requests).toEqual([]);
});
