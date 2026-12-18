import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openShell(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);

    return requests;
}

test("Responsive desktop and mobile layout", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });

    const requests = await openShell(page);

    const editor = page.locator(".editor-panel");
    const preview = page.locator(".preview-panel");

    await expect(page.locator(".builder-layout")).toHaveCSS(
        "display", "grid"
    );

    let left = await editor.boundingBox();
    let right = await preview.boundingBox();

    expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
    expect(Math.abs(left.y - right.y)).toBeLessThan(2);

    await page.setViewportSize({ width: 375, height: 812 });

    left = await editor.boundingBox();
    right = await preview.boundingBox();

    expect(right.y).toBeGreaterThanOrEqual(left.y + left.height);

    expect(await page.locator("html").evaluate(
        element => element.scrollWidth <= element.clientWidth
    )).toBe(true);

    expect(requests).toEqual([]);
});

test("Four local theme presets and independent card theme", async ({ page }) => {
    const requests = await openShell(page);

    const body = page.locator("body");
    const card = page.locator("#contact-preview");

    const presets = [
        ["default", "rgb(248, 250, 252)"],
        ["professional-light", "rgb(241, 245, 249)"],
        ["professional-dark", "rgb(24, 24, 27)"],
        ["monochrome", "rgb(245, 245, 245)"]
    ];

    for (const [theme, background] of presets) {
        await body.evaluate(
            (element, value) => element.setAttribute("data-theme", value),
            theme
        );

        await expect(body).toHaveCSS("background-color", background);

        const qrColors = await body.evaluate(element => {
            const style = element.ownerDocument.defaultView.getComputedStyle(element);

            return [
                style.getPropertyValue("--qr-foreground").trim(),
                style.getPropertyValue("--qr-background").trim()
            ];
        });

        expect(qrColors).toEqual(["#000000", "#FFFFFF"]);
    }

    await body.evaluate(element =>
        element.setAttribute("data-theme", "professional-dark")
    );

    await card.evaluate(element =>
        element.setAttribute("data-theme", "default")
    );

    await expect(body).toHaveCSS("background-color", "rgb(24, 24, 27)");
    await expect(card).toHaveCSS("background-color", "rgb(248, 250, 252)");
    await expect(card).toHaveCSS("color", "rgb(17, 24, 39)");

    expect(requests).toEqual([]);
});
