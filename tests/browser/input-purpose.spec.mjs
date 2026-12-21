import { test, expect } from "@playwright/test";

const shellURL = new URL("../../create/index.html", import.meta.url).href;

const purposes = Object.freeze({
    givenName: "given-name",
    familyName: "family-name",
    organization: "organization",
    jobTitle: "organization-title",
    email: "email",
    telephone: "tel",
    streetAddress: "street-address",
    city: "address-level2",
    region: "address-level1",
    postalCode: "postal-code",
    country: "country-name"
});

test("Only approved contact fields expose standardized input purposes", async ({ page }) => {
    await page.goto(shellURL);

    for (const [id, token] of Object.entries(purposes)) {
        await expect(page.locator(`#${id}`))
            .toHaveAttribute("autocomplete", token);

        await expect(page.locator(`#${id}`))
            .toHaveAttribute("aria-describedby", `${id}-error`);
    }

    for (const id of [
        "displayName",
        "biography",
        "department",
        "conference",
        "link-label-1",
        "link-url-1"
    ]) {
        await expect(page.locator(`#${id}`))
            .toHaveAttribute("autocomplete", "off");
    }

    await expect(
        page.locator("[data-contact-field]:not([autocomplete='off'])")
    ).toHaveCount(11);
});

test("Purpose-marked contact edits preserve explicit sharing and reset", async ({ page }) => {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);

    await expect(page.getByRole("status"))
        .toContainText("Draft valid");

    await page.locator("#givenName").fill("Alex");
    await page.locator("#familyName").fill("Morgan");

    await page.locator("#contact-details summary").click();

    await page.locator("#email").fill("alex@example.com");
    await page.locator("#telephone").fill("803-555-0133");

    const contact = await page.evaluate(() =>
        globalThis.FollowContactEditor.getValidatedContact()
    );

    expect(contact.givenName).toBe("Alex");
    expect(contact.familyName).toBe("Morgan");
    expect(contact.email).toBe("alex@example.com");

    await expect(page.locator("[data-share-field]:checked"))
        .toHaveCount(0);

    await expect(page.locator("#sharing-preview"))
        .not.toContainText("alex@example.com");

    expect(await page.evaluate(() =>
        globalThis.FollowDisclosure.getSelectedContact()
    )).toBeNull();

    await page.locator("#displayName").fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();

    await page.getByLabel("Share display name", { exact: true }).check();

    await expect(page.locator("#sharing-preview"))
        .toContainText("Alex Morgan");

    await expect(page.locator("#sharing-preview"))
        .not.toContainText("alex@example.com");

    expect((await page.evaluate(() =>
        globalThis.FollowDisclosure.getSelectedContact()
    )).email).toBe("");

    await page.locator("#email").fill("invalid-email");

    await expect(page.locator("#email"))
        .toHaveAttribute("aria-invalid", "true");

    expect(await page.evaluate(() =>
        globalThis.FollowDisclosure.getSelectedContact()
    )).toBeNull();

    await page.locator("#email").fill("alex@example.com");

    await expect(page.locator("#email"))
        .toHaveAttribute("aria-invalid", "false");

    await expect(page.locator("#sharing-preview"))
        .not.toContainText("alex@example.com");

    page.once("dialog", dialog => dialog.accept());

    await page.getByRole("button", {
        name: "Reset builder",
        exact: true
    }).click();

    for (const id of Object.keys(purposes)) {
        await expect(page.locator(`#${id}`)).toHaveValue("");
    }

    await expect(page.locator("[data-share-field]:checked"))
        .toHaveCount(0);

    expect(await page.evaluate(() =>
        globalThis.FollowDisclosure.getSelectedContact()
    )).toBeNull();

    await expect(page.locator("#sharing-preview"))
        .toContainText("No information selected");

    expect(requests).toEqual([]);
});