import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";

const builder = new URL("../../create/index.html", import.meta.url).href;

async function open(page) {
    const requests = [];
    const errors = [];
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(builder);
    await page.locator("#artifact-mode").selectOption("landing");
    await expect(page.locator("#artifact-landing-row")).toBeVisible();
    return { requests, errors };
}

async function generate(page) {
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-review")).toBeVisible();
    await expect(page.locator("#artifact-acknowledge")).not.toBeChecked();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#artifact-output")).toBeVisible();
}

async function download(page, format) {
    const event = page.waitForEvent("download");
    await page.locator(`#download-${format}`).click();
    const downloaded = await event;
    expect(downloaded.suggestedFilename()).toBe(`4o11o-landing-qr.${format}`);
    expect(await downloaded.failure()).toBeNull();
    return readFile(await downloaded.path());
}

async function decodePng(page, bytes) {
    const image = await page.evaluate(async source => {
        const element = new globalThis.Image();
        await new Promise((resolve, reject) => {
            element.onload = resolve;
            element.onerror = reject;
            element.src = source;
        });
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = element.naturalWidth;
        canvas.height = element.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(element, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let binary = "";
        for (let i = 0; i < pixels.length; i += 8192) {
            binary += String.fromCharCode(...pixels.subarray(i, i + 8192));
        }
        return { size: canvas.width, data: globalThis.btoa(binary) };
    }, `data:image/png;base64,${bytes.toString("base64")}`);
    const pixels = new Uint8ClampedArray(Buffer.from(image.data, "base64"));
    const result = jsQR(pixels, image.size, image.size, {
        inversionAttempts: "dontInvert"
    });
    expect(result).not.toBeNull();
    return result.data;
}

test("Landing-page QR needs no entered contact, reviews only HTTPS URL and independently decodes", async ({ page }) => {
    const observed = await open(page);
    const input = page.locator("#artifact-landing-url");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    await input.fill("https://example.org/my-card/index.html");
    await expect(page.locator("#artifact-review-button")).toBeEnabled();
    await page.locator("#artifact-review-button").click();
    await expect(page.locator("#artifact-included"))
        .toContainText("https://example.org/my-card/index.html");
    await expect(page.locator("#artifact-included"))
        .not.toContainText("example.com/private");
    await expect(page.locator("#artifact-acknowledge")).not.toBeChecked();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#artifact-output")).toBeVisible();
    const png = await download(page, "png");
    const svg = await download(page, "svg");
    expect(await decodePng(page, png))
        .toBe("https://example.org/my-card/index.html");
    expect(svg.toString("utf8")).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Unsafe or nonpublic URL candidates cannot be reviewed", async ({ page }) => {
    const observed = await open(page);
    const input = page.locator("#artifact-landing-url");
    for (const address of [
        "http://example.org/card", "file:///card.html", ["java", "script:alert(1)"].join(""),
        "https://localhost/card", "https://user:password@example.org/card",
        "https://example.org\\other", "not a URL"
    ]) {
        await input.fill(address);
        await expect(page.locator("#artifact-review-button")).toBeDisabled();
        await expect(page.locator("#artifact-output")).toBeHidden();
    }
    await input.fill("https://example.org/card");
    await expect(page.locator("#artifact-review-button")).toBeEnabled();
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("URL revisions, mode changes and reset revoke authorization and prior artifacts", async ({ page }) => {
    const observed = await open(page);
    const input = page.locator("#artifact-landing-url");
    await input.fill("https://example.org/card");
    await generate(page);
    await expect(page.locator("#download-png")).toBeEnabled();
    await input.fill("https://example.org/updated");
    await expect(page.locator("#artifact-output")).toBeHidden();
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    await generate(page);
    await page.locator("#artifact-mode").selectOption("contact");
    await expect(page.locator("#artifact-output")).toBeHidden();
    await page.locator("#artifact-mode").selectOption("landing");
    await expect(input).toHaveValue("https://example.org/updated");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(input).toHaveValue("");
    await expect(page.locator("#artifact-review-button")).toBeDisabled();
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});

test("Published-page QR excludes even explicitly shared contact fields and social links", async ({ page }) => {
    const observed = await open(page);
    await page.getByLabel("Display name", { exact: true }).fill("Synthetic Person");
    await page.locator("#professional-links summary").click();
    await page.getByLabel("Link 1 label", { exact: true }).fill("Private Portfolio");
    await page.getByLabel("Link 1 URL", { exact: true })
        .fill("https://example.com/private-portfolio");
    await page.getByLabel("Share link 1", { exact: true }).check();
    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();
    await page.locator("#artifact-landing-url").fill("https://example.org/public-card/");
    await generate(page);
    const review = page.locator("#artifact-included");
    await expect(review).toContainText("https://example.org/public-card/");
    await expect(review).not.toContainText("Synthetic Person");
    await expect(review).not.toContainText("private-portfolio");
    expect(await decodePng(page, await download(page, "png")))
        .toBe("https://example.org/public-card/");
    expect(observed.requests).toEqual([]);
    expect(observed.errors).toEqual([]);
});
