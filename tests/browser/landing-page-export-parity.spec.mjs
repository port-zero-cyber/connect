import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

test.describe.configure({ timeout: 90000 });

const builderURL = new URL("../../create/index.html", import.meta.url).href;

async function openBuilder(page) {
    await page.goto(builderURL);
    await expect(page.locator("#editor-status")).toContainText("Draft valid");
    await page.locator("#displayName").fill("Avery Example");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
}

async function addLink(page, slot, label, url, share = true) {
    if (slot > 1) {
        await page.locator("#add-link").click();
    }
    await page.locator(`#link-label-${slot}`).fill(label);
    await page.locator(`#link-url-${slot}`).fill(url);
    if (share) {
        await page.locator(`[data-share-link="${slot}"]`).check();
    }
}

async function uploadImage(page, id, color) {
    const data = await page.evaluate(fill => {
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 32;
        const context = canvas.getContext("2d");
        context.fillStyle = fill;
        context.fillRect(0, 0, 64, 32);
        return canvas.toDataURL("image/png").split(",")[1];
    }, color);
    await page.locator(`#${id}`).setInputFiles({
        name: "synthetic-image.png",
        mimeType: "image/png",
        buffer: Buffer.from(data, "base64")
    });
    await expect(page.locator(`#${id}-status`)).toHaveText("Image processed locally.");
}

async function exportHTML(page, testInfo) {
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await expect(page.locator("#artifact-acknowledge")).not.toBeChecked();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();

    const pending = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe("4o11o-contact.html");
    expect(await download.failure()).toBeNull();
    const path = testInfo.outputPath("approved-landing-page.html");
    await download.saveAs(path);
    const content = await readFile(path, "utf8");
    expect(content).toMatch(/^<!doctype html>/i);
    expect(content).not.toMatch(/<script\b/i);
    return { path, content };
}

async function openExport(context, path, errors) {
    const exported = await context.newPage();
    exported.on("pageerror", error => errors.push(error.message));
    await exported.goto(pathToFileURL(path).href);
    return exported;
}

async function observe(context, page) {
    const traffic = [];
    const errors = [];
    context.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            traffic.push(request.url());
        }
    });
    await context.route(/^https?:\/\//i, route => route.abort());
    page.on("pageerror", error => errors.push(error.message));
    return { traffic, errors };
}

test("Downloaded HTML faithfully preserves selected name, biography, images and labeled links", async ({ page, context }, testInfo) => {
    const audit = await observe(context, page);
    await openBuilder(page);
    await page.locator("#biography").fill("Professional speaker and community mentor.");
    await page.locator('[data-share-field="biography"]').check();
    await page.locator("#professional-details summary").click();
    await page.locator("#organization").fill("PRIVATE_ORGANIZATION_SENTINEL");
    await page.locator("#professional-links summary").click();
    await addLink(page, 1, "LinkedIn Profile", "https://example.org/linkedin");
    await addLink(page, 2, "GitHub Portfolio", "https://example.com/portfolio");
    await addLink(page, 3, "Private Website", "https://example.net/private", false);
    await page.locator("#photos-branding summary").click();
    await uploadImage(page, "profile-photo", "#006644");
    await uploadImage(page, "organization-logo", "#DD3300");
    await page.locator("#share-profile-photo").check();
    await page.locator("#share-organization-logo").check();

    const shared = page.locator("#sharing-preview");
    const links = [
        { label: "LinkedIn Profile", url: "https://example.org/linkedin" },
        { label: "GitHub Portfolio", url: "https://example.com/portfolio" }
    ];
    await expect(shared).toContainText("Avery Example");
    await expect(shared).toContainText("Professional speaker and community mentor.");
    await expect(shared).not.toContainText("PRIVATE_ORGANIZATION_SENTINEL");
    await expect(shared.locator("img")).toHaveCount(2);
    for (const link of links) {
        await expect(shared.getByRole("link", { name: link.label, exact: true }))
            .toHaveAttribute("href", link.url);
    }
    await expect(shared.getByRole("link", { name: "Private Website" })).toHaveCount(0);

    const result = await exportHTML(page, testInfo);
    expect(result.content).not.toContain("PRIVATE_ORGANIZATION_SENTINEL");
    expect(result.content).not.toContain("https://example.net/private");

    const exported = await openExport(context, result.path, audit.errors);
    await expect(exported.locator("body")).toContainText("Avery Example");
    await expect(exported.locator("body")).toContainText("Professional speaker and community mentor.");
    await expect(exported.locator("img")).toHaveCount(2);
    const alignment = await exported.evaluate(() => {
        const doc = globalThis.document;
        return {
            title: globalThis.getComputedStyle(doc.querySelector("h1")).textAlign,
            photos: globalThis.getComputedStyle(doc.querySelector(".images")).justifyContent
        };
    });
    expect(alignment).toEqual({ title: "center", photos: "center" });
    await expect.poll(() => exported.locator("img").evaluateAll(images =>
        images.every(image => image.complete && image.naturalWidth > 0)
    )).toBe(true);
    for (const link of links) {
        const anchor = exported.getByRole("link", { name: link.label, exact: true });
        await expect(anchor).toHaveAttribute("href", link.url);
        await expect(anchor).toBeVisible();
    }
    await expect(exported.getByRole("link", { name: "Private Website" })).toHaveCount(0);
    await expect(exported.locator("body")).not.toContainText("PRIVATE_ORGANIZATION_SENTINEL");
    await expect(exported.locator("body")).not.toContainText("https://example.net/private");
    expect(audit.traffic).toEqual([]);
    expect(audit.errors).toEqual([]);
});

test("Standalone landing page remains mobile-readable, themed and interactive offline", async ({ page, context }, testInfo) => {
    const audit = await observe(context, page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openBuilder(page);
    await page.locator("#professional-links summary").click();
    await addLink(page, 1, "Professional Website", "https://example.org/profile");
    await page.locator("#appearance-themes summary").click();
    await page.locator("#card-theme").selectOption("professional-dark");

    const result = await exportHTML(page, testInfo);
    const exported = await openExport(context, result.path, audit.errors);
    await exported.setViewportSize({ width: 390, height: 844 });
    await expect(exported.locator("body")).toContainText("Avery Example");
    const link = exported.getByRole("link", { name: "Professional Website", exact: true });
    await expect(link).toHaveAttribute("href", "https://example.org/profile");
    await expect(link).toBeVisible();
    await expect(exported.locator("body"))
        .not.toContainText("https://example.org/profile");
    const presentation = await exported.evaluate(() => {
        const anchor = [...globalThis.document.querySelectorAll("a")]
            .find(item => item.textContent.trim() === "Professional Website");
        const rectangle = anchor.getBoundingClientRect();
        return {
            linkWidth: rectangle.width,
            linkHeight: rectangle.height,
            docWidth: globalThis.document.documentElement.scrollWidth,
            viewportWidth: globalThis.innerWidth,
            background: globalThis.getComputedStyle(globalThis.document.body).backgroundColor,
            scriptCount: globalThis.document.querySelectorAll("script").length,
            externalStyleCount: globalThis.document.querySelectorAll('link[rel="stylesheet"]').length
        };
    });
    expect(presentation.linkWidth).toBeGreaterThanOrEqual(200);
    expect(presentation.linkHeight).toBeGreaterThanOrEqual(44);
    expect(presentation.docWidth).toBeLessThanOrEqual(presentation.viewportWidth + 1);
    expect(presentation.background).not.toBe("rgb(255, 255, 255)");
    expect(presentation.scriptCount).toBe(0);
    expect(presentation.externalStyleCount).toBe(0);
    expect(audit.traffic).toEqual([]);
    expect(audit.errors).toEqual([]);
});
