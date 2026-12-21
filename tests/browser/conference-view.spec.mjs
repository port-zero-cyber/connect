import { test, expect } from "@playwright/test";
import jsQR from "jsqr";

const shellURL = new URL("../../create/index.html", import.meta.url).href;
const observations = new WeakMap();

test.describe.configure({ timeout: 90000 });

async function open(page, forceFallback = false) {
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

    await page.addInitScript(fallback => {
        const audit = { active: new Set(), storage: [] };
        const create = globalThis.URL.createObjectURL;
        const revoke = globalThis.URL.revokeObjectURL;

        globalThis.URL.createObjectURL = function (blob) {
            const url = create.call(this, blob);
            audit.active.add(url);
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
            if (!prototype) {
                continue;
            }

            for (const method of methods) {
                const original = prototype[method];
                if (typeof original === "function") {
                    prototype[method] = function (...args) {
                        audit.storage.push(method);
                        return original.apply(this, args);
                    };
                }
            }
        }

        if (fallback) {
            globalThis.Element.prototype.requestFullscreen = function () {
                return Promise.reject(new Error("Synthetic fullscreen denial."));
            };
        }

        globalThis.conferenceAudit = audit;
    }, forceFallback);

    await page.goto(shellURL);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await expect(page.locator("#conference-dialog")).toBeHidden();
}

test.afterEach(async ({ page }) => {
    const audit = observations.get(page);
    if (audit) {
        expect(audit.requests).toEqual([]);
        expect(audit.errors).toEqual([]);
        expect(await page.context().cookies()).toEqual([]);
        expect(await page.evaluate(() => globalThis.conferenceAudit.storage)).toEqual([]);
    }
});

async function ready(page, type = "contact") {
    await page.locator("#displayName").fill("Synthetic conference contact");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();

    if (type === "contact") {
        await page.locator("#artifact-mode").selectOption("contact");
    }
    if (type === "website") {
        await page.locator("#professional-links summary").click();
        await page.locator("#link-label-1").fill("Conference destination");
        await page.locator("#link-url-1").fill("https://example.com/conference");
        await page.locator('[data-share-link="1"]').check();
        await page.locator("#artifact-mode").selectOption("website");
        await page.locator("#artifact-website").selectOption("0");
    }

    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-png")).toBeEnabled();
    await expect(page.locator("#conference-open")).toBeEnabled();
}

async function scan(page) {
    const raster = await page.evaluate(async () => {
        const image = globalThis.document.getElementById("conference-qr");
        await image.decode();
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const samples = [
            context.getImageData(0, 0, 1, 1).data,
            context.getImageData(31, 31, 1, 1).data,
            context.getImageData(canvas.width - 1, canvas.height - 1, 1, 1).data
        ];
        let binary = "";
        for (let i = 0; i < pixels.data.length; i += 8192) {
            binary += String.fromCharCode(...pixels.data.subarray(i, i + 8192));
        }
        return {
            width: canvas.width,
            height: canvas.height,
            encoded: globalThis.btoa(binary),
            quiet: samples.map(sample => Array.from(sample))
        };
    });

    for (const pixel of raster.quiet) {
        expect(pixel).toEqual([255, 255, 255, 255]);
    }

    const result = jsQR(
        new Uint8ClampedArray(Buffer.from(raster.encoded, "base64")),
        raster.width,
        raster.height,
        { inversionAttempts: "dontInvert" }
    );

    expect(result).not.toBeNull();
    return result.data;
}

test("Authorized contact QR alone opens a scanner-readable presentation", async ({ page }) => {
    await open(page, true);
    await ready(page);
    const payload = await page.evaluate(() =>
        globalThis.FollowArtifactController.getState().review.payload
    );
    const source = await page.locator("#artifact-qr-preview").getAttribute("src");
    const activeBefore = await page.evaluate(() =>
        [...globalThis.conferenceAudit.active]
    );

    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();
    await expect(page.locator("#conference-close")).toBeFocused();
    await expect(page.locator("#conference-heading")).toHaveText("Contact QR code");
    await expect(page.locator("#conference-qr")).toHaveAttribute("src", source);
    expect(await scan(page)).toBe(payload);
    expect(await page.evaluate(() => [...globalThis.conferenceAudit.active])).toEqual(activeBefore);
    expect(await page.locator("#conference-dialog [data-contact-field]").count()).toBe(0);
});

test("Website QR presentation retains only the reviewed destination", async ({ page }) => {
    await open(page, true);
    await page.locator("#biography").fill("PRIVATE_CONFERENCE_SENTINEL");
    await ready(page, "website");
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-heading")).toHaveText("Website QR code");
    expect(await scan(page)).toBe("https://example.com/conference");
    expect(await page.locator("#conference-dialog").textContent()).not.toContain("PRIVATE_CONFERENCE_SENTINEL");
    await page.locator("#conference-close").click();
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeFocused();
    await expect(page.locator("#conference-qr")).not.toHaveAttribute("src", /.+/);
});

test("Fallback modal supports Escape, repeated entry and mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, true);
    await ready(page);
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-status")).toContainText("fullscreen is unavailable");
    await expect(page.locator("#conference-dialog")).toBeVisible();

    const bounds = await page.locator("#conference-qr").boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds.x).toBeGreaterThanOrEqual(-1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(321);
    expect(bounds.y).toBeGreaterThanOrEqual(-1);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(569);

    await page.keyboard.press("Escape");
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeFocused();
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();
    await page.locator("#conference-close").click();
    await expect(page.locator("#conference-dialog")).toBeHidden();
});

test("Changing the selected draft revokes presentation and its artifact", async ({ page }) => {
    await open(page, true);
    await ready(page);
    const source = await page.locator("#artifact-qr-preview").getAttribute("src");
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();

    await page.evaluate(() => {
        const name = globalThis.document.getElementById("displayName");
        name.value = "Changed synthetic contact";
        name.dispatchEvent(new globalThis.Event("input", { bubbles: true }));
    });

    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await expect(page.locator("#conference-qr")).not.toHaveAttribute("src", /.+/);
    expect(await page.evaluate(url => globalThis.conferenceAudit.active.has(url), source)).toBe(false);
    expect(await page.evaluate(() => globalThis.FollowConferenceView.getState().open)).toBe(false);
});

test("Confirmed profile replacement and page exit dismiss the presentation", async ({ page }) => {
    await open(page, true);
    await ready(page);
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();

    await page.evaluate(async () => {
        const txn = globalThis.FollowProfileTransaction;
        const payload = globalThis.FollowProfileCodec.serializeProfile(txn.captureProfile());
        const file = new globalThis.File([payload], "synthetic.json", {
            type: "application/json"
        });
        const candidate = await txn.prepare(file);
        txn.commit(candidate, true);
    });

    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await expect(page.locator("#download-png")).toBeHidden();

    // Profile import resets artifact mode to HTML. This conference test
    // explicitly chooses Contact QR before re-authorizing presentation.
    await page.locator("#artifact-mode").selectOption("contact");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#conference-open")).toBeEnabled();
    await page.locator("#conference-open").click();
    await expect(page.locator("#conference-dialog")).toBeVisible();

    await page.evaluate(() => globalThis.dispatchEvent(
        new globalThis.PageTransitionEvent("pagehide", { persisted: true })
    ));
    await expect(page.locator("#conference-dialog")).toBeHidden();
    await expect(page.locator("#conference-open")).toBeDisabled();
    await page.evaluate(() => globalThis.dispatchEvent(
        new globalThis.PageTransitionEvent("pageshow", { persisted: true })
    ));
    await expect(page.locator("#conference-open")).toBeDisabled();
});
