import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

for (const [section, title] of [
    ["about", "About 4o11o"],
    ["privacy", "Privacy and Data Handling"]
]) {
    test(`${section} informational page is script-free, offline and navigable`, async ({ page, context }) => {
        await context.setOffline(true);
        const outbound = [];
        const errors = [];
        page.on("request", request => {
            if (/^https?:/i.test(request.url())) outbound.push(request.url());
        });
        page.on("pageerror", error => errors.push(error.message));

        const url = pathToFileURL(resolve(section, "index.html")).href;
        await page.goto(url);
        await expect(page).toHaveTitle(new RegExp(title, "i"));
        await expect(page.locator("main h1")).toHaveCount(1);
        await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#main-content");
        await expect(page.locator("script")).toHaveCount(0);
        await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(2);
        await expect(page.locator('meta[http-equiv="Content-Security-Policy"]'))
            .toHaveAttribute("content", /connect-src 'none'/);

        await page.locator('a[href="../create/index.html"]').first().click();
        await expect(page.locator("#artifact-mode")).toBeVisible();
        expect(outbound).toEqual([]);
        expect(errors).toEqual([]);
    });
}

test("builder footer gives accessible links to both local information pages", async ({ page, context }) => {
    await context.setOffline(true);
    const outbound = [];
    page.on("request", request => {
        if (/^https?:/i.test(request.url())) outbound.push(request.url());
    });
    await page.goto(pathToFileURL(resolve("create", "index.html")).href);

    const navigation = page.locator("#project-info-nav");
    await expect(navigation).toHaveAttribute("aria-label", "Project information");
    await expect(navigation.locator('a[href="../about/index.html"]')).toHaveText("About 4o11o");
    await expect(navigation.locator('a[href="../privacy/index.html"]')).toHaveText("Privacy");

    await navigation.locator('a[href="../privacy/index.html"]').click();
    await expect(page.locator("main h1")).toHaveText("Privacy and data handling");
    expect(outbound).toEqual([]);
});
