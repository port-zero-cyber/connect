import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openBuilder(page) {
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

function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(pair => {
        const value = Number.parseInt(pair, 16) / 255;

        return value <= 0.04045
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4);
    });

    return channels[0] * 0.2126 +
        channels[1] * 0.7152 +
        channels[2] * 0.0722;
}

function ratio(first, second) {
    const values = [
        luminance(first),
        luminance(second)
    ].sort((a, b) => a - b);

    return (values[1] + 0.05) / (values[0] + 0.05);
}

test("All preset text and control contrast boundaries are maintained", async ({ page }) => {
    const requests = await openBuilder(page);

    const builder = page.getByLabel("Application theme", { exact: true });
    const card = page.getByLabel("Contact card theme", { exact: true });

    const presets = [
        "default",
        "professional-light",
        "professional-dark",
        "monochrome"
    ];

    const tokens = [
        "--bg-color",
        "--surface-color",
        "--text-color",
        "--muted-text-color",
        "--accent-color",
        "--accent-hover-color",
        "--accent-text-color",
        "--control-border-color",
        "--success-color",
        "--warning-color",
        "--error-color",
        "--qr-foreground",
        "--qr-background"
    ];

    for (const preset of presets) {
        await builder.selectOption(preset);
        await card.selectOption(preset);

        for (const selector of [
            "body",
            "#contact-preview",
            "#sharing-preview"
        ]) {
            const values = await page.locator(selector).evaluate(
                (element, names) => {
                    const style = element.ownerDocument.defaultView.getComputedStyle(element);

                    return Object.fromEntries(
                        names.map(name => [
                            name,
                            style.getPropertyValue(name).trim()
                        ])
                    );
                },
                tokens
            );

            for (const background of ["--bg-color", "--surface-color"]) {
                for (const foreground of [
                    "--text-color",
                    "--muted-text-color",
                    "--accent-color",
                    "--success-color",
                    "--warning-color",
                    "--error-color"
                ]) {
                    expect(
                        ratio(values[foreground], values[background]),
                        `${preset} ${foreground} against ${background}`
                    ).toBeGreaterThanOrEqual(4.5);
                }

                expect(
                    ratio(values["--control-border-color"], values[background])
                ).toBeGreaterThanOrEqual(3);
            }

            for (const accent of ["--accent-color", "--accent-hover-color"]) {
                expect(
                    ratio(values[accent], values["--accent-text-color"])
                ).toBeGreaterThanOrEqual(4.5);
            }

            expect(values["--qr-foreground"]).toBe("#000000");
            expect(values["--qr-background"]).toBe("#FFFFFF");
        }
    }

    expect(await page.evaluate(() =>
        globalThis.FollowThemeController.contrast("#000000", "#FFFFFF")
    )).toBe(21);

    expect(requests).toEqual([]);
});

test("Custom accents remain independent and unsafe values are rejected", async ({ page }) => {
    const requests = await openBuilder(page);

    const builder = page.getByLabel("Application accent color", { exact: true });
    const card = page.getByLabel("Contact card accent color", { exact: true });

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    await builder.fill("#005A32");
    await card.fill("#8B0000");

    const builderAccentColor = () => page.evaluate(() => {
        const header = globalThis.document.querySelector("header.app-header");
        if (!header) return null;

        const probe = globalThis.document.createElement("span");
        probe.style.color = "var(--accent-color)";
        header.append(probe);

        try {
            return globalThis.getComputedStyle(probe).color;
        } finally {
            probe.remove();
        }
    });

    await expect.poll(builderAccentColor).toBe("rgb(0, 90, 50)");

    for (const selector of ["#contact-preview", "#sharing-preview"]) {
        await expect(page.locator(`${selector} .preview-name`)).toHaveCSS(
            "color", "rgb(139, 0, 0)"
        );
    }

    await expect(builder).toHaveAttribute("aria-invalid", "false");
    await expect(card).toHaveAttribute("aria-invalid", "false");

    await card.fill("#FFFFFF");

    await expect(card).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#card-accent-error")).toContainText(
        "Insufficient contrast"
    );

    await card.fill("#123456; background: url(https://example.invalid/probe)");

    await expect(card).toHaveAttribute("aria-invalid", "true");

    await expect(page.locator("#contact-preview .preview-name")).toHaveCSS(
        "color", "rgb(139, 0, 0)"
    );

    expect(await page.evaluate(() =>
        globalThis.FollowThemeController.getPreferences()
    )).toEqual({
        builderTheme: "default",
        cardTheme: "default",
        builderAccent: "#005A32",
        cardAccent: "#8B0000"
    });

    await page.getByLabel("Contact card theme", { exact: true }).selectOption(
        "professional-dark"
    );

    await expect(card).toHaveValue("");
    await expect(builder).toHaveValue("#005A32");

    await card.fill("#FFFFFF");

    await expect(card).toHaveAttribute("aria-invalid", "false");

    await expect(page.locator("#contact-preview .preview-name")).toHaveCSS(
        "color", "rgb(255, 255, 255)"
    );

    await page.evaluate(() =>
        globalThis.FollowThemeController.reset()
    );

    await expect(builder).toHaveValue("");
    await expect(card).toHaveValue("");

    await expect.poll(builderAccentColor).toBe("rgb(79, 70, 229)");

    await expect(page.locator("#contact-preview .preview-name")).toHaveCSS(
        "color", "rgb(79, 70, 229)"
    );

    expect(requests).toEqual([]);
});
