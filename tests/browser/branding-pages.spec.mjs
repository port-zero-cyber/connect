import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

for (const section of ["create", "about", "privacy"]) {
    test(`${section} orbital branding renders offline under restrictive CSP`, async ({ page, context }) => {
        await context.setOffline(true);
        const outbound = [];
        const errors = [];
        page.on("request", request => {
            if (/^https?:/i.test(request.url())) outbound.push(request.url());
        });
        page.on("pageerror", error => errors.push(error.message));

        await page.goto(pathToFileURL(resolve(section, "index.html")).href);

        const logo = page.locator("header.app-header img.brand-mark");
        await expect(logo).toHaveCount(1);
        await expect(logo).toHaveAttribute("alt", "4o11o");
        await expect(logo).toHaveAttribute("src", "../assets/branding/4o11o-orbit-header.png");
        await expect(logo).toBeVisible();
        await expect.poll(async () => logo.evaluate(img => img.complete && img.naturalWidth > 0))
            .toBe(true);
        await expect(page.locator("header.app-header .brand-tagline")).toHaveText("Get my 411.");
        await expect(page.locator("header.app-header > p")).toHaveText("Create. Scan. Share.");
        await expect(page.locator('meta[http-equiv="Content-Security-Policy"]'))
            .toHaveAttribute("content", /img-src 'self'/);
        await expect(page.locator('meta[http-equiv="Content-Security-Policy"]'))
            .toHaveAttribute("content", /connect-src 'none'/);
        expect(outbound).toEqual([]);
        expect(errors).toEqual([]);
    });
}
