import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const shellURL = new URL("../../create/index.html", import.meta.url).href;
const observations = new WeakMap();

test.describe.configure({ timeout: 120000 });

test.afterEach(async ({ page }) => {
    const recorded = observations.get(page);

    if (recorded) {
        expect(recorded.requests).toEqual([]);
        expect(recorded.errors).toEqual([]);
    }
});

async function open(page) {
    const requests = [];
    const errors = [];

    observations.set(page, { requests, errors });
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);

    await page.locator("#photos-branding > summary").click();
    await page.locator("#displayName").fill("Synthetic Professional");
    await page.locator("#sharing-preferences > summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();
}

async function upload(page, id, color) {
    const encoded = await page.evaluate(value => {
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 32;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/png").split(",")[1];
    }, color);

    await page.locator(`#${id}`).setInputFiles({
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: Buffer.from(encoded, "base64")
    });

    await expect(page.locator(`#${id}-status`))
        .toHaveText("Image processed locally.");
}

async function generateHTML(page) {
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
}

async function exportedCard(page, testInfo, filename) {
    const started = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const download = await started;
    const path = testInfo.outputPath(filename);
    await download.saveAs(path);
    const html = (await readFile(path)).toString("utf8");
    const exported = await page.context().newPage();
    await exported.goto(pathToFileURL(path).href);
    return { html, exported };
}

test("Three image slots independently disclose both logos in reviewed standalone HTML", async ({ page }, testInfo) => {
    await open(page);
    await upload(page, "profile-photo", "#005A32");
    await upload(page, "organization-logo", "#FF0000");
    await upload(page, "organization-logo-2", "#0000FF");

    await expect(page.locator("#share-organization-logo-2"))
        .not.toBeChecked();
    await expect(page.locator("#contact-preview img")).toHaveCount(3);
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);

    await page.locator("#share-profile-photo").check();
    await page.locator("#share-organization-logo").check();
    await page.locator("#share-organization-logo-2").check();

    await expect(page.locator("#sharing-preview img")).toHaveCount(3);
    await generateHTML(page);
    await expect(page.locator("#artifact-included"))
        .toContainText("Additional organization logo");

    const first = await exportedCard(page, testInfo, "all-three.html");
    try {
        await expect(first.exported.getByAltText("Profile photograph"))
            .toHaveCount(1);
        await expect(first.exported.getByAltText("Organization logo", { exact: true }))
            .toHaveCount(1);
        await expect(first.exported.getByAltText("Additional organization logo"))
            .toHaveCount(1);
        await expect(first.exported.locator("img")).toHaveCount(3);
        expect(first.html).not.toMatch(/<script\b/i);
    } finally {
        await first.exported.close();
    }

    await page.locator("#share-organization-logo-2").uncheck();
    await expect(page.locator("#download-html")).toBeHidden();
    await expect(page.locator("#sharing-preview img")).toHaveCount(2);
    await generateHTML(page);
    await expect(page.locator("#artifact-included"))
        .not.toContainText("Additional organization logo");

    const second = await exportedCard(page, testInfo, "without-second-logo.html");
    try {
        await expect(second.exported.locator("img")).toHaveCount(2);
        await expect(second.exported.getByAltText("Additional organization logo"))
            .toHaveCount(0);
        expect(second.html).not.toContain('alt="Additional organization logo"');
    } finally {
        await second.exported.close();
    }
});

test("Three images round-trip through private version-one backup with independent sharing", async ({ page }, testInfo) => {
    await open(page);
    await upload(page, "profile-photo", "#005A32");
    await upload(page, "organization-logo", "#FF0000");
    await upload(page, "organization-logo-2", "#0000FF");
    await page.locator("#share-organization-logo-2").check();

    await page.locator("#more-tools > summary").click();
    await page.locator("#profile-review-backup").click();
    await expect(page.locator("#profile-backup-details"))
        .toContainText("Additional organization logo");
    await page.locator("#profile-backup-acknowledge").check();

    const started = page.waitForEvent("download");
    await page.locator("#profile-download").click();
    const backup = await started;
    const file = testInfo.outputPath("three-image-private-backup.json");
    await backup.saveAs(file);
    const profile = JSON.parse((await readFile(file)).toString("utf8"));

    expect(profile.version).toBe(1);
    expect(Object.keys(profile.images)).toEqual([
        "profilePhoto", "organizationLogo", "organizationLogo2"
    ]);
    expect(profile.sharing.images).toEqual(["organizationLogo2"]);

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(page.locator("#contact-preview img")).toHaveCount(0);

    await page.locator("#profile-import-file").setInputFiles(file);
    await expect(page.locator("#profile-import-confirm")).toBeEnabled();
    await expect(page.locator("#profile-import-details img")).toHaveCount(3);
    await page.locator("#profile-import-confirm").click();
    await expect(page.locator("#contact-preview img")).toHaveCount(3);
    await expect(page.locator("#sharing-preview img")).toHaveCount(1);
    await expect(page.locator("#share-organization-logo-2")).toBeChecked();
    await expect(page.locator("#share-organization-logo")).not.toBeChecked();
    await expect(page.locator("#share-profile-photo")).not.toBeChecked();
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#download-html")).toBeHidden();
});
