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

    await expect(page.getByRole("status")).toContainText("Draft valid");

    return requests;
}

async function raster(page) {
    const data = await page.evaluate(() => {
        const canvas = globalThis.document.createElement("canvas");

        canvas.width = 32;
        canvas.height = 32;

        const context = canvas.getContext("2d");

        context.fillStyle = "#4F46E5";
        context.fillRect(0, 0, 32, 32);

        return canvas.toDataURL("image/png").split(",")[1];
    });

    return {
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: Buffer.from(data, "base64")
    };
}

async function resetBuilder(page, confirmed = true) {
    page.once("dialog", dialog =>
        confirmed ? dialog.accept() : dialog.dismiss()
    );

    await page.getByRole("button", {
        name: "Reset builder",
        exact: true
    }).click();
}

test("Complete reset clears contact data and restores default configuration", async ({ page }) => {
    const requests = await openBuilder(page);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    await page.locator("#professional-links summary").click();
    await page.getByLabel("Link 1 label", { exact: true }).fill("Portfolio");
    await page.getByLabel("Link 1 URL", { exact: true }).fill("https://example.com");
    await page.getByLabel("Share link 1", { exact: true }).check();

    await page.getByRole("button", { name: "Add link", exact: true }).click();

    await page.locator("#photos-branding summary").click();

    const image = await raster(page);

    for (const [label, id] of [
        ["Profile photograph", "profile-photo"],
        ["Organization logo", "organization-logo"]
    ]) {
        await page.getByLabel(label, { exact: true }).setInputFiles(image);

        await expect(page.locator(`#${id}-status`)).toHaveText(
            "Image processed locally."
        );
    }

    await page.getByLabel("Share profile photograph", { exact: true }).check();

    await expect(page.locator("#sharing-preview img")).toHaveCount(1);
    await expect(page.locator("#contact-preview img")).toHaveCount(2);

    await page.locator("#appearance-themes summary").click();

    await page.getByLabel("Application theme", { exact: true }).selectOption("professional-dark");
    await page.getByLabel("Contact card theme", { exact: true }).selectOption("monochrome");
    await page.getByLabel("Application accent color", { exact: true }).fill("#FFFFFF");
    await page.getByLabel("Contact card accent color", { exact: true }).fill("#005A32");

    await page.locator("#contact-details summary").click();
    await page.getByLabel("Email address", { exact: true }).fill("invalid-email");

    await resetBuilder(page);

    await expect(page.locator("#reset-status")).toContainText("Local draft information cleared");

    for (const field of await page.locator("[data-contact-field]").all()) {
        await expect(field).toHaveValue("");
        await expect(field).toHaveAttribute("aria-invalid", "false");
    }

    for (const field of await page.locator("[data-link-row] input:not([type=checkbox])").all()) {
        await expect(field).toHaveValue("");
    }

    await expect(page.locator(".editor-panel input[type=checkbox]:checked:not(#attribution-enabled)")).toHaveCount(0);
    await expect(page.locator("#attribution-enabled")).toBeChecked();
    await expect(page.locator("[data-link-row]:not([hidden])")).toHaveCount(1);
    await expect(page.locator("#profile-photo")).toHaveValue("");
    await expect(page.locator("#organization-logo")).toHaveValue("");

    await expect(page.locator("#contact-preview img")).toHaveCount(0);
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);

    await expect(page.locator("#contact-preview")).toContainText("Your contact card will appear here.");
    await expect(page.locator("#sharing-preview")).toContainText("No information selected");

    const state = await page.evaluate(() => ({
        contact: globalThis.FollowContactEditor.getValidatedContact(),
        selected: globalThis.FollowDisclosure.getSelectedContact(),
        privateImages: globalThis.FollowContactImages.getPrivateImages(),
        selectedImages: globalThis.FollowContactImages.getSelectedImages(),
        themes: globalThis.FollowThemeController.getPreferences()
    }));

    expect(state.contact.displayName).toBe("");
    expect(state.contact.links).toEqual([]);
    expect(state.selected).toBeNull();
    expect(state.privateImages).toEqual({});
    expect(state.selectedImages).toEqual({});

    expect(state.themes).toEqual({
        builderTheme: "default",
        cardTheme: "default",
        builderAccent: "",
        cardAccent: ""
    });

    await expect(page.locator(".editor-panel details[open]")).toHaveCount(1);
    await expect(page.getByLabel("Display name", { exact: true })).toBeFocused();

    expect(requests).toEqual([]);
});

test("Cancelled reset preserves the current draft and disclosure", async ({ page }) => {
    const requests = await openBuilder(page);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    await resetBuilder(page, false);

    await expect(page.locator("#reset-status")).toContainText("Reset cancelled");
    await expect(page.getByLabel("Display name", { exact: true })).toHaveValue("Alex Morgan");

    await expect(page.getByLabel("Share display name", { exact: true })).toBeChecked();
    await expect(page.locator("#sharing-preview")).toContainText("Alex Morgan");

    expect(requests).toEqual([]);
});

test("Reset cancels pending image processing without restoring cleared images", async ({ page }) => {
    const requests = await openBuilder(page);

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");
    await page.locator("#photos-branding summary").click();

    const image = await raster(page);

    await page.evaluate(() => {
        const original = globalThis.File.prototype.arrayBuffer;

        globalThis.File.prototype.arrayBuffer = function () {
            return new Promise(resolve => {
                globalThis.releaseImageRead = async () => {
                    resolve(await original.call(this));
                };
            });
        };
    });

    await page.getByLabel("Profile photograph", { exact: true }).setInputFiles(image);

    await expect(page.locator("#profile-photo-status")).toHaveText("Processing image locally.");

    await resetBuilder(page);

    await page.evaluate(async () => {
        await globalThis.releaseImageRead();
    });

    await expect(page.locator("#profile-photo-status")).toHaveText("");
    await expect(page.locator("#share-profile-photo")).toBeDisabled();
    await expect(page.locator("#contact-preview img")).toHaveCount(0);
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);

    expect(await page.evaluate(() =>
        globalThis.FollowContactImages.getPrivateImages()
    )).toEqual({});

    expect(requests).toEqual([]);
});
