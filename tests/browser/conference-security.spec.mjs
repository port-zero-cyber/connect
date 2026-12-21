import { test, expect } from "@playwright/test";
import jsQR from "jsqr";

const shellURL = new URL("../../create/index.html", import.meta.url).href;
const observations = new WeakMap();

test.describe.configure({ timeout: 90000 });

async function open(page) {
    const requests = [];
    const errors = [];
    observations.set(page, { requests, errors });

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());

    await page.addInitScript(() => {
        const audit = { active: new Set(), creations: 0, writes: [] };
        const create = globalThis.URL.createObjectURL;
        const revoke = globalThis.URL.revokeObjectURL;

        globalThis.URL.createObjectURL = function (blob) {
            const url = create.call(this, blob);
            audit.active.add(url);
            audit.creations++;
            return url;
        };
        globalThis.URL.revokeObjectURL = function (url) {
            audit.active.delete(url);
            return revoke.call(this, url);
        };

        for (const [prototype, methods] of [
            [globalThis.Storage?.prototype, ["setItem", "removeItem", "clear"]],
            [globalThis.IDBFactory?.prototype, ["open", "deleteDatabase"]],
            [globalThis.CacheStorage?.prototype, ["open", "delete"]]
        ]) {
            if (prototype) {
                for (const method of methods) {
                    const original = prototype[method];
                    if (typeof original === "function") {
                        prototype[method] = function (...args) {
                            audit.writes.push(method);
                            return original.apply(this, args);
                        };
                    }
                }
            }
        }

        globalThis.presentationAudit = audit;
    });

    await page.goto(shellURL);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();
}

test.afterEach(async ({ page }) => {
    const audit = observations.get(page);
    if (!audit) {
        return;
    }
    expect(audit.requests).toEqual([]);
    expect(audit.errors).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
    expect(await page.evaluate(() => globalThis.presentationAudit.writes)).toEqual([]);
});

async function prepare(page, mode = "contact") {
    await page.locator("#displayName").fill("Synthetic presenter");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();

    if (mode === "contact") {
        await page.locator("#artifact-mode").selectOption("contact");
    }
    if (mode === "website") {
        await page.locator("#professional-links summary").click();
        await page.locator("#link-label-1").fill("Selected site");
        await page.locator("#link-url-1").fill("https://example.com/conference");
        await page.locator('[data-share-link="1"]').check();
        await page.locator("#artifact-mode").selectOption("website");
        await page.locator("#artifact-website").selectOption("0");
    } else if (mode !== "contact") {
        await page.locator("#artifact-mode").selectOption(mode);
    }

    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();

    if (["contact", "website"].includes(mode)) {
        await expect(page.locator("#download-png")).toBeEnabled();
        await expect(page.locator("#conference-open")).toBeEnabled();
    } else {
        await expect(page.locator("#conference-open")).toBeDisabled();
    }
}

async function installSyntheticFullscreen(page) {
    await page.evaluate(() => {
        const stage = globalThis.document.getElementById("conference-stage");
        const native = { active: false, requests: 0, exits: 0 };
        Object.defineProperty(globalThis.document, "fullscreenElement", {
            configurable: true,
            get() {
                return native.active ? stage : null;
            }
        });
        stage.requestFullscreen = () => {
            native.requests++;
            native.active = true;
            globalThis.document.dispatchEvent(new globalThis.Event("fullscreenchange"));
            return Promise.resolve();
        };
        globalThis.document.exitFullscreen = () => {
            native.exits++;
            native.active = false;
            globalThis.document.dispatchEvent(new globalThis.Event("fullscreenchange"));
            return Promise.resolve();
        };
        globalThis.syntheticNative = native;
    });
}

async function rasterAndCheck(page) {
    const result = await page.evaluate(async () => {
        const presented = globalThis.document.getElementById("conference-qr");
        const original = globalThis.document.getElementById("artifact-qr-preview");
        await Promise.all([presented.decode(), original.decode()]);
        const width = presented.naturalWidth;
        const height = presented.naturalHeight;
        const source = presented.getAttribute("src");
        const sameURL = source === original.getAttribute("src");

        function raster(image) {
            const canvas = globalThis.document.createElement("canvas");
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext("2d");
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, canvas.width, canvas.height).data;
        }

        const pixels = raster(presented);
        const originalPixels = raster(original);
        let identical = pixels.length === originalPixels.length;
        let binary = true;
        let quiet = true;
        const quietPixels = 32; // 4 modules at the established 8-pixel scale.

        for (let offset = 0; offset < pixels.length; offset += 4) {
            const point = offset / 4;
            const x = point % width;
            const y = Math.floor(point / width);
            const gray = pixels[offset];

            if (
                gray !== pixels[offset + 1] ||
                gray !== pixels[offset + 2] ||
                pixels[offset + 3] !== 255 ||
                (gray !== 0 && gray !== 255)
            ) {
                binary = false;
            }
            if (
                (x < quietPixels || y < quietPixels ||
                    x >= width - quietPixels || y >= height - quietPixels) &&
                gray !== 255
            ) {
                quiet = false;
            }
            if (
                pixels[offset] !== originalPixels[offset] ||
                pixels[offset + 1] !== originalPixels[offset + 1] ||
                pixels[offset + 2] !== originalPixels[offset + 2] ||
                pixels[offset + 3] !== originalPixels[offset + 3]
            ) {
                identical = false;
            }
        }

        let encoded = "";
        for (let offset = 0; offset < pixels.length; offset += 8192) {
            encoded += String.fromCharCode(
                ...pixels.subarray(offset, offset + 8192)
            );
        }

        return {
            width,
            height,
            sameURL,
            identical,
            binary,
            quiet,
            encoded: globalThis.btoa(encoded)
        };
    });

    expect(result.sameURL).toBe(true);
    expect(result.width).toBeGreaterThan(0);
    expect(result.width).toBe(result.height);
    expect(result.identical).toBe(true);
    expect(result.binary).toBe(true);
    expect(result.quiet).toBe(true);

    const decoded = jsQR(
        new Uint8ClampedArray(Buffer.from(result.encoded, "base64")),
        result.width,
        result.height,
        { inversionAttempts: "dontInvert" }
    );
    expect(decoded).not.toBeNull();
    return decoded.data;
}

test("Presentation is unavailable before QR authorization and for non-QR artifacts", async ({ page }) => {
    await open(page);
    await page.locator("#conference-open").evaluate(button => {
        button.disabled = false;
        button.click();
    });
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();

    await page.locator("#displayName").fill("Synthetic presenter");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await expect(page.locator("#conference-open")).toBeDisabled();

    await page.locator("#artifact-mode").selectOption("vcf");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-vcf")).toBeEnabled();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await expect(page.locator("#conference-dialog")).toBeHidden();
});

test("Synthetic native fullscreen enter, explicit exit and browser exit restore focus", async ({ page }) => {
    await open(page);
    await prepare(page);
    await installSyntheticFullscreen(page);

    await page.locator("#conference-open").click();
    await expect(page.getByRole("dialog", { name: "Contact QR code" })).toBeVisible();
    await expect(page.locator("#conference-close")).toBeFocused();
    await expect.poll(() => page.evaluate(() =>
        globalThis.FollowConferenceView.getState().nativeFullscreen
    )).toBe(true);
    await page.locator("#conference-close").click();
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeFocused();

    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();
    await page.evaluate(() => {
        globalThis.syntheticNative.active = false;
        globalThis.document.dispatchEvent(new globalThis.Event("fullscreenchange"));
    });
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeFocused();

    expect(await page.evaluate(() => ({
        requests: globalThis.syntheticNative.requests,
        exits: globalThis.syntheticNative.exits,
        active: globalThis.syntheticNative.active
    }))).toEqual({ requests: 2, exits: 1, active: false });
});

test("Delayed fullscreen failure cannot revive an invalidated presentation", async ({ page }) => {
    await open(page);
    await prepare(page);
    await page.evaluate(() => {
        const stage = globalThis.document.getElementById("conference-stage");
        stage.requestFullscreen = () => new Promise((resolve, reject) => {
            globalThis.delayedFullscreen = { resolve, reject };
        });
    });

    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();
    await page.evaluate(() => {
        const input = globalThis.document.getElementById("displayName");
        input.value = "Edited after presentation";
        input.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
    });
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();

    await page.evaluate(() => {
        globalThis.delayedFullscreen.reject(new Error("Late fullscreen rejection"));
    });
    await expect(page.locator("#conference-status")).toBeEmpty();
    expect(await page.evaluate(() => globalThis.FollowConferenceView.getState())).toEqual({
        open: false,
        nativeFullscreen: false,
        sourceURL: null
    });
});

test("Unavailable fullscreen retains a keyboard-accessible mobile modal", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page);
    await prepare(page);
    await page.evaluate(() => {
        const stage = globalThis.document.getElementById("conference-stage");
        stage.requestFullscreen = () => Promise.reject(new Error("Denied"));
    });

    await page.locator("#conference-open").click();
    await expect(page.getByRole("dialog", { name: "Contact QR code" })).toBeVisible();
    await expect(page.locator("#conference-status")).toContainText("fullscreen is unavailable");
    await expect(page.locator("#conference-close")).toBeFocused();

    const image = await page.locator("#conference-qr").boundingBox();
    expect(image).not.toBeNull();
    expect(image.x).toBeGreaterThanOrEqual(-1);
    expect(image.x + image.width).toBeLessThanOrEqual(321);
    expect(image.y).toBeGreaterThanOrEqual(-1);
    expect(image.y + image.height).toBeLessThanOrEqual(569);

    await page.keyboard.press("Tab");
    await expect(page.locator("#conference-close")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#conference-close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeFocused();
    expect(await page.evaluate(() => [...globalThis.presentationAudit.active].length)).toBe(2);
});

test("Contact presentation preserves exact QR pixels, quiet zone and private-field exclusion", async ({ page }) => {
    await open(page);
    await page.locator("#biography").fill("PRIVATE_PRESENTATION_NEVER_SHARE_319");
    await prepare(page);
    const expected = await page.evaluate(() =>
        globalThis.FollowArtifactController.getState().review.payload
    );
    expect(expected).not.toContain("PRIVATE_PRESENTATION_NEVER_SHARE_319");
    const original = await page.evaluate(() => ({
        created: globalThis.presentationAudit.creations,
        urls: [...globalThis.presentationAudit.active]
    }));

    await page.locator("#conference-open").click();
    expect(await rasterAndCheck(page)).toBe(expected);
    expect(await page.locator("#conference-dialog").textContent())
        .not.toContain("PRIVATE_PRESENTATION_NEVER_SHARE_319");
    expect(await page.evaluate(() => ({
        created: globalThis.presentationAudit.creations,
        urls: [...globalThis.presentationAudit.active]
    }))).toEqual(original);
});

test("Website presentation encodes only the chosen destination and mode change closes it", async ({ page }) => {
    await open(page);
    await page.locator("#biography").fill("PRIVATE_WEBSITE_NEVER_SHARE_543");
    await prepare(page, "website");
    await page.locator("#conference-open").click();
    expect(await rasterAndCheck(page)).toBe("https://example.com/conference");
    expect(await page.locator("#conference-dialog").textContent())
        .not.toContain("PRIVATE_WEBSITE_NEVER_SHARE_543");

    await page.evaluate(() => {
        const mode = globalThis.document.getElementById("artifact-mode");
        mode.value = "contact";
        mode.dispatchEvent(new globalThis.Event("change", { bubbles: true }));
    });
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await expect(page.locator("#conference-qr")).not.toHaveAttribute("src", /.+/);
});
