import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

test("Application shell loads offline with accessible structure", async ({ page }) => {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());

    await page.goto(shellURL);

    await expect(page).toHaveTitle(
        "4o11o | Create Your Contact Card"
    );

    await expect(page.getByRole("main")).toBeVisible();

    await expect(
        page.getByRole("heading", {
            name: "Create your digital contact card"
        })
    ).toBeVisible();

    await expect(page.locator("details")).toHaveCount(7);

    const section = page.locator("#professional-details");
    const summary = section.locator("summary");

    await summary.focus();
    await expect(summary).toBeFocused();

    await summary.press("Enter");
    await expect(section).toHaveAttribute("open", "");

    await summary.press("Enter");
    await expect(section).not.toHaveAttribute("open", "");

    await expect(
        page.getByRole("button", { name: "Generate QR code" })
    ).toBeDisabled();

    await expect(
        page.getByRole("button", { name: "Download contact card" })
    ).toBeDisabled();

    expect(requests).toEqual([]);
});
