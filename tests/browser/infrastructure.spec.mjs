import { test, expect } from "@playwright/test";

const fixtureURL = new URL(
    "../fixtures/browser-smoke.html",
    import.meta.url
).href;

async function openFixture(page) {
    const networkRequests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            networkRequests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());

    await page.goto(fixtureURL);

    return networkRequests;
}

test("Offline filesystem loading and local stylesheet", async ({ page }) => {
    const requests = await openFixture(page);

    await expect(page).toHaveTitle("4o11o Browser Test Fixture");

    await expect(
        page.getByRole("heading", {
            name: "4o11o Browser Verification"
        })
    ).toBeVisible();

    await expect(page.locator("body")).toHaveCSS(
        "background-color",
        "rgb(248, 250, 252)"
    );

    expect(page.url()).toBe(fixtureURL);
    expect(requests).toEqual([]);
});

test("Offline accessible contact input", async ({ page }) => {
    const requests = await openFixture(page);

    const input = page.getByRole("textbox", {
        name: "Synthetic name"
    });

    await input.focus();
    await expect(input).toBeFocused();

    await input.fill("Alex Morgan");
    await expect(input).toHaveValue("Alex Morgan");

    await input.clear();
    await expect(input).toHaveValue("");

    expect(requests).toEqual([]);
});
