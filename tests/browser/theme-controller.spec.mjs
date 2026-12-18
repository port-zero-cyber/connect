import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openThemes(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);

    await page.locator("#appearance-themes summary").click();

    return requests;
}

test("All theme presets operate through independent user controls", async ({ page }) => {
    const requests = await openThemes(page);

    const builder = page.getByLabel("Application theme", { exact: true });
    const card = page.getByLabel("Contact card theme", { exact: true });

    const privatePreview = page.locator("#contact-preview");
    const sharingPreview = page.locator("#sharing-preview");
    const body = page.locator("body");

    const presets = [
        ["default", "rgb(248, 250, 252)"],
        ["professional-light", "rgb(241, 245, 249)"],
        ["professional-dark", "rgb(24, 24, 27)"],
        ["monochrome", "rgb(245, 245, 245)"]
    ];

    for (const [theme, color] of presets) {
        await builder.selectOption(theme);

        await expect(body).toHaveCSS("background-color", color);
        await expect(privatePreview).toHaveCSS(
            "background-color", "rgb(248, 250, 252)"
        );
        await expect(sharingPreview).toHaveCSS(
            "background-color", "rgb(248, 250, 252)"
        );
    }

    for (const [theme, color] of presets) {
        await card.selectOption(theme);

        await expect(privatePreview).toHaveCSS("background-color", color);
        await expect(sharingPreview).toHaveCSS("background-color", color);
        await expect(body).toHaveCSS(
            "background-color", "rgb(245, 245, 245)"
        );
    }

    await card.selectOption("professional-dark");

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await expect(privatePreview).toContainText("Alex Morgan");
    await expect(privatePreview).toHaveCSS(
        "background-color", "rgb(24, 24, 27)"
    );

    expect(await page.evaluate(() =>
        globalThis.FollowThemeController.getThemes()
    )).toEqual({
        builderTheme: "monochrome",
        cardTheme: "professional-dark"
    });

    expect(requests).toEqual([]);
});

test("Unsupported theme values are rejected and defaults can be restored", async ({ page }) => {
    const requests = await openThemes(page);

    const builder = page.getByLabel("Application theme", { exact: true });
    const card = page.getByLabel("Contact card theme", { exact: true });

    await builder.selectOption("professional-dark");
    await card.selectOption("monochrome");

    await builder.evaluate(element => {
        element.value = "unsupported-theme";

        element.dispatchEvent(
            new globalThis.Event("change", { bubbles: true })
        );
    });

    await expect(page.locator("#theme-status")).toContainText("rejected");
    await expect(builder).toHaveValue("professional-dark");
    await expect(card).toHaveValue("monochrome");

    await page.evaluate(() =>
        globalThis.FollowThemeController.reset()
    );

    await expect(builder).toHaveValue("default");
    await expect(card).toHaveValue("default");

    await expect(page.locator("body")).toHaveCSS(
        "background-color", "rgb(248, 250, 252)"
    );

    await expect(page.locator("#contact-preview")).toHaveCSS(
        "background-color", "rgb(248, 250, 252)"
    );

    await expect(page.locator("#sharing-preview")).toHaveCSS(
        "background-color", "rgb(248, 250, 252)"
    );

    expect(requests).toEqual([]);
});
