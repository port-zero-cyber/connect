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
            name: "Create your landing page"
        })
    ).toBeVisible();

    await expect(page.locator("details")).toHaveCount(9);
    await expect(page.locator("#more-tools")).not.toHaveAttribute("open", "");

    const section = page.locator("#professional-details");
    const summary = section.locator("summary");

    await summary.focus();
    await expect(summary).toBeFocused();

    await summary.press("Enter");
    await expect(section).toHaveAttribute("open", "");

    await summary.press("Enter");
    await expect(section).not.toHaveAttribute("open", "");

    await expect(page.locator("#artifact-generate")).toBeDisabled();

    await expect(page.locator("#download-html")).toBeDisabled();
    await expect(page.locator("#download-html")).toBeHidden();

    await page.locator("#artifact-mode").selectOption("html");

    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await expect(page.locator("#download-html")).toBeDisabled();
    await expect(page.locator("#download-html")).toBeHidden();

    expect(requests).toEqual([]);
});
