import { test, expect } from "@playwright/test";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

async function openBuilder(page) {
    const requests = [];
    const errors = [];

    page.on("pageerror", error => errors.push(error.message));

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());

    await page.goto(shellURL);

    await expect(page.getByRole("status")).toContainText("Draft valid");

    return { requests, errors };
}

test("Contact processing does not invoke persistent storage or outbound requests", async ({ page }) => {
    await page.addInitScript(() => {
        const calls = [];

        globalThis.phase3StorageCalls = calls;

        const targets = [
            [globalThis.Storage?.prototype, ["setItem", "removeItem", "clear"]],
            [globalThis.IDBFactory?.prototype, ["open", "deleteDatabase"]],
            [globalThis.CacheStorage?.prototype, ["open", "delete"]]
        ];

        for (const [prototype, methods] of targets) {
            if (!prototype) {
                continue;
            }

            for (const method of methods) {
                const original = prototype[method];

                if (typeof original !== "function") {
                    continue;
                }

                prototype[method] = function (...args) {
                    calls.push(method);

                    return original.apply(this, args);
                };
            }
        }
    });

    const { requests, errors } = await openBuilder(page);

    const cookiesBefore = await page.context().cookies();

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.getByLabel("Biography", { exact: true }).fill("Synthetic private information");

    await page.locator("#professional-links summary").click();

    await page.getByLabel("Link 1 label", { exact: true }).fill("Portfolio");
    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.invalid/profile");

    await page.locator("#sharing-preferences summary").click();

    await page.getByLabel("Share display name", { exact: true }).check();

    await expect(page.locator("#sharing-preview")).not.toContainText(
        "Synthetic private information"
    );

    expect(await page.evaluate(() =>
        globalThis.phase3StorageCalls
    )).toEqual([]);

    expect(await page.context().cookies()).toEqual(cookiesBefore);

    expect(page.url()).toBe(shellURL);
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
});

test("Temporary image object URLs are released after processing", async ({ page }) => {
    await page.addInitScript(() => {
        const active = new Set();
        const audit = { created: 0, revoked: 0, active };

        const create = globalThis.URL.createObjectURL;
        const revoke = globalThis.URL.revokeObjectURL;

        globalThis.URL.createObjectURL = function (blob) {
            const url = create.call(this, blob);

            audit.created++;
            active.add(url);

            return url;
        };

        globalThis.URL.revokeObjectURL = function (url) {
            if (active.delete(url)) {
                audit.revoked++;
            }

            return revoke.call(this, url);
        };

        globalThis.phase3ObjectURLs = audit;
    });

    const { requests, errors } = await openBuilder(page);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");
    await page.locator("#photos-branding summary").click();

    const data = await page.evaluate(() => {
        const canvas = globalThis.document.createElement("canvas");

        canvas.width = 64;
        canvas.height = 64;

        const context = canvas.getContext("2d");

        context.fillRect(0, 0, 64, 64);

        return canvas.toDataURL("image/png").split(",")[1];
    });

    await page.getByLabel("Profile photograph", { exact: true }).setInputFiles({
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: Buffer.from(data, "base64")
    });

    await expect(page.locator("#profile-photo-status")).toHaveText(
        "Image processed locally."
    );

    const audit = await page.evaluate(() => ({
        created: globalThis.phase3ObjectURLs.created,
        revoked: globalThis.phase3ObjectURLs.revoked,
        active: globalThis.phase3ObjectURLs.active.size
    }));

    expect(audit).toEqual({
        created: 1,
        revoked: 1,
        active: 0
    });

    await page.getByRole("button", {
        name: "Remove profile photograph",
        exact: true
    }).click();

    await expect(page.locator("#contact-preview img")).toHaveCount(0);

    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
});

test("Mobile layout and keyboard-accessible controls remain usable", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });

    const { requests, errors } = await openBuilder(page);

    const name = page.getByLabel("Display name", { exact: true });

    await name.focus();
    await expect(name).toBeFocused();

    await name.press("A");
    await expect(name).toHaveValue("A");

    const sharing = page.locator("#sharing-preferences summary");

    await sharing.focus();
    await sharing.press("Enter");

    await expect(page.locator("#sharing-preferences")).toHaveAttribute("open", "");

    const checkbox = page.getByRole("checkbox", {
        name: "Share display name",
        exact: true
    });

    await checkbox.focus();
    await checkbox.press("Space");

    await expect(checkbox).toBeChecked();
    await expect(page.locator("#sharing-preview .preview-name")).toHaveText("A");

    for (const section of await page.locator(".editor-panel details").all()) {
        if (!(await section.getAttribute("open") !== null)) {
            await section.locator("summary").click();
        }
    }

    const unlabeled = await page.locator(
        ".editor-panel input, .editor-panel textarea, .editor-panel select"
    ).evaluateAll(elements =>
        elements.filter(element =>
            !element.labels || element.labels.length === 0
        ).map(element => element.id)
    );

    expect(unlabeled).toEqual([]);

    const dimensions = await page.locator("html").evaluate(element => ({
        width: element.clientWidth,
        contentWidth: element.scrollWidth
    }));

    expect(dimensions.contentWidth).toBeLessThanOrEqual(dimensions.width);

    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
});
