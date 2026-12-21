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

    await page.getByLabel("Display name", { exact: true }).fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();

    await page.locator("#photos-branding summary").click();

    return requests;
}

async function raster(page, mimeType = "image/png") {
    const data = await page.evaluate(type => {
        const canvas = globalThis.document.createElement("canvas");

        canvas.width = 800;
        canvas.height = 400;

        const context = canvas.getContext("2d");

        context.fillStyle = "#4F46E5";
        context.fillRect(0, 0, 800, 400);

        return canvas.toDataURL(type).split(",")[1];
    }, mimeType);

    return Buffer.from(data, "base64");
}

test("PNG images are resized locally and independently disclosed", async ({ page }) => {
    const requests = await openBuilder(page);

    const buffer = await raster(page);

    await page.getByLabel("Profile photograph", { exact: true }).setInputFiles({
        name: "synthetic.png",
        mimeType: "image/png",
        buffer
    });

    await expect(page.locator("#profile-photo-status")).toHaveText(
        "Image processed locally."
    );

    const privateImage = page.locator("#contact-preview img");
    const sharedImage = page.locator("#sharing-preview img");

    await expect(privateImage).toHaveCount(1);
    await expect(sharedImage).toHaveCount(0);

    expect(await privateImage.evaluate(element => [
        element.naturalWidth,
        element.naturalHeight
    ])).toEqual([512, 256]);

    await page.getByLabel("Share profile photograph", { exact: true }).check();

    await expect(sharedImage).toHaveCount(1);

    await page.getByLabel("Share profile photograph", { exact: true }).uncheck();

    await expect(sharedImage).toHaveCount(0);
    await expect(privateImage).toHaveCount(1);

    expect(requests).toEqual([]);
});

test("JPEG metadata is discarded by PNG re-encoding", async ({ page }) => {
    const requests = await openBuilder(page);

    const jpeg = await raster(page, "image/jpeg");

    const metadata = Buffer.from("SYNTHETIC_PRIVATE_METADATA", "utf8");
    const segment = Buffer.alloc(4);

    segment[0] = 255;
    segment[1] = 254;
    segment.writeUInt16BE(metadata.length + 2, 2);

    const buffer = Buffer.concat([
        jpeg.subarray(0, 2),
        segment,
        metadata,
        jpeg.subarray(2)
    ]);

    expect(buffer.includes(metadata)).toBe(true);

    await page.getByLabel("Organization logo", { exact: true }).setInputFiles({
        name: "synthetic.jpg",
        mimeType: "image/jpeg",
        buffer
    });

    await expect(page.locator("#organization-logo-status")).toHaveText(
        "Image processed locally."
    );

    await page.getByLabel("Share organization logo", { exact: true }).check();

    const images = await page.evaluate(() =>
        globalThis.FollowContactImages.getSelectedImages()
    );

    const logo = images.organizationLogo;

    expect(logo.mimeType).toBe("image/png");

    const output = Buffer.from(logo.dataURL.split(",")[1], "base64");

    expect(output.includes(metadata)).toBe(false);
    expect([...output.subarray(0, 8)]).toEqual(
        [137, 80, 78, 71, 13, 10, 26, 10]
    );

    expect(requests).toEqual([]);
});

test("Active formats, false signatures and oversized images are rejected", async ({ page }) => {
    const requests = await openBuilder(page);

    const input = page.getByLabel("Profile photograph", { exact: true });
    const status = page.locator("#profile-photo-status");

    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

    await input.setInputFiles({
        name: "synthetic.svg",
        mimeType: "image/svg+xml",
        buffer: svg
    });

    await expect(status).toContainText("Choose a PNG or JPEG");

    await input.setInputFiles({
        name: "false.png",
        mimeType: "image/png",
        buffer: svg
    });

    await expect(status).toContainText("Invalid PNG");

    const excessive = await raster(page);

    excessive.writeUInt32BE(4097, 16);

    await input.setInputFiles({
        name: "excessive.png",
        mimeType: "image/png",
        buffer: excessive
    });

    const dimensionGuidance =
        "Unsupported image dimensions. Use a PNG or JPEG " +
        "between 1 and 4,096 pixels per side, with no more " +
        "than 12 million pixels total.";

    await expect(status).toHaveText(dimensionGuidance);

    // Test total pixel capacity separately from side limits.
    const tooManyPixels = await raster(page);
    tooManyPixels.writeUInt32BE(4000, 16);
    tooManyPixels.writeUInt32BE(3001, 20);

    await input.setInputFiles({
        name: "too-many-pixels.png",
        mimeType: "image/png",
        buffer: tooManyPixels
    });

    await expect(status).toHaveText(dimensionGuidance);

    await input.setInputFiles({
        name: "oversized.png",
        mimeType: "image/png",
        buffer: Buffer.alloc(5 * 1024 * 1024 + 1)
    });

    await expect(status).toContainText("Choose a PNG or JPEG");

    await expect(page.locator("#contact-preview img")).toHaveCount(0);
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);
    await expect(page.locator("#share-profile-photo")).toBeDisabled();

    expect(requests).toEqual([]);
});

test("Image replacement and removal revoke sharing authorization", async ({ page }) => {
    const requests = await openBuilder(page);

    const input = page.getByLabel("Profile photograph", { exact: true });
    const share = page.getByLabel("Share profile photograph", { exact: true });

    const buffer = await raster(page);

    await input.setInputFiles({
        name: "first.png",
        mimeType: "image/png",
        buffer
    });

    await expect(page.locator("#profile-photo-status")).toHaveText(
        "Image processed locally."
    );

    await share.check();

    await expect(page.locator("#sharing-preview img")).toHaveCount(1);

    await input.setInputFiles({
        name: "replacement.png",
        mimeType: "image/png",
        buffer
    });

    await expect(page.locator("#profile-photo-status")).toHaveText(
        "Image processed locally."
    );

    await expect(share).not.toBeChecked();
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);

    await share.check();

    await page.getByRole("button", {
        name: "Remove profile photograph",
        exact: true
    }).click();

    await expect(page.locator("#contact-preview img")).toHaveCount(0);
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);
    await expect(share).toBeDisabled();

    expect(await page.evaluate(() =>
        globalThis.FollowContactImages.getSelectedImages()
    )).toEqual({});

    expect(requests).toEqual([]);
});
