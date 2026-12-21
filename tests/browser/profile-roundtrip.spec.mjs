import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const shellURL = new URL("../../create/index.html", import.meta.url).href;
const observations = new WeakMap();

test.describe.configure({ timeout: 120000 });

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
        const targets = [
            [globalThis.Storage?.prototype, ["setItem", "removeItem", "clear"]],
            [globalThis.IDBFactory?.prototype, ["open", "deleteDatabase"]],
            [globalThis.CacheStorage?.prototype, ["open", "delete"]]
        ];
        for (const [prototype, methods] of targets) {
            if (!prototype) { continue; }
            for (const method of methods) {
                const original = prototype[method];
                if (typeof original !== "function") { continue; }
                prototype[method] = function (...args) {
                    audit.storage.push(method);
                    return original.apply(this, args);
                };
            }
        }
        globalThis.roundTripAudit = audit;
    });
    await page.goto(shellURL);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#editor-status")).toContainText("Draft valid");
}

test.afterEach(async ({ page }) => {
    const observed = observations.get(page);
    if (observed) {
        expect(observed.requests).toEqual([]);
        expect(observed.errors).toEqual([]);
        expect(await page.context().cookies()).toEqual([]);
        expect(await page.evaluate(() => globalThis.roundTripAudit.storage)).toEqual([]);
    }
});

async function expand(page) {
    for (const summary of await page.locator(".editor-panel details > summary").all()) {
        if (await summary.evaluate(element => !element.parentElement.open)) {
            await summary.click();
        }
    }
}

async function activeURLs(page) {
    return page.evaluate(() => [...globalThis.roundTripAudit.active]);
}

async function snapshot(page) {
    return page.evaluate(() => {
        const doc = globalThis.document;
        return {
            profile: globalThis.FollowProfileTransaction.captureProfile(),
            artifact: globalThis.FollowArtifactController.getReadyArtifact("html"),
            fields: [...doc.querySelectorAll("[data-contact-field]")].map(input => input.value),
            checks: [...doc.querySelectorAll("[data-share-field], [data-share-link], #share-profile-photo, #share-organization-logo, #share-organization-logo-2")].map(input => input.checked),
            links: [...doc.querySelectorAll("[data-link-row]")].map(row => ({
                hidden: row.hidden,
                values: [...row.querySelectorAll("input:not([type=checkbox])")].map(input => input.value)
            })),
            controls: ["builder-theme", "builder-accent", "card-theme", "card-accent"].map(id => doc.getElementById(id).value),
            urls: [...globalThis.roundTripAudit.active]
        };
    });
}

async function raster(page, color) {
    const encoded = await page.evaluate(fill => {
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 32;
        const context = canvas.getContext("2d");
        context.fillStyle = fill;
        context.fillRect(0, 0, 64, 32);
        return canvas.toDataURL("image/png").split(",")[1];
    }, color);
    return Buffer.from(encoded, "base64");
}

async function uploadImage(page, id, color) {
    await page.locator(`#${id}`).setInputFiles({
        name: "synthetic.png", mimeType: "image/png", buffer: await raster(page, color)
    });
    await expect(page.locator(`#${id}-status`)).toHaveText("Image processed locally.");
}

async function imagePixels(page, dataURL) {
    return page.evaluate(async source => {
        const image = new globalThis.Image();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = source;
        });
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        return {
            width: canvas.width, height: canvas.height,
            bytes: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data)
        };
    }, dataURL);
}

async function backup(page, testInfo, name) {
    await page.locator("#profile-review-backup").click();
    await expect(page.locator("#profile-backup-review")).toBeVisible();
    await expect(page.locator("#profile-download")).toBeDisabled();
    await page.locator("#profile-backup-acknowledge").check();
    const event = page.waitForEvent("download");
    await page.locator("#profile-download").click();
    const result = await event;
    expect(result.suggestedFilename()).toBe("4o11o-profile.json");
    expect(await result.failure()).toBeNull();
    const path = testInfo.outputPath(`${name}.json`);
    await result.saveAs(path);
    const bytes = await readFile(path);
    const text = bytes.toString("utf8");
    expect(Buffer.from(text, "utf8")).toEqual(bytes);
    expect(text.endsWith("\n")).toBe(true);
    expect(text.startsWith("\uFEFF")).toBe(false);
    await expect(page.locator("#profile-backup-review")).toBeHidden();
    await expect(page.locator("#profile-download")).toBeDisabled();
    return { path, bytes, value: JSON.parse(text) };
}

async function select(page, value, name = "candidate.json", mimeType = "application/json") {
    await page.locator("#profile-import-file").setInputFiles({
        name, mimeType, buffer: Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value), "utf8")
    });
}

async function reviewReady(page) {
    await expect(page.locator("#profile-import-review")).toBeVisible();
    await expect(page.locator("#profile-import-confirm")).toBeEnabled();
}

async function confirm(page) {
    await page.locator("#profile-import-confirm").click();
    await expect(page.locator("#profile-status")).toContainText("Profile imported locally");
    await expect(page.locator("#profile-import-review")).toBeHidden();
}

async function readyHTML(page) {
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
}

async function baseline(page) {
    await open(page);
    await expand(page);
    await page.locator("#displayName").fill("Original Contact");
    await page.locator("#biography").fill("ORIGINAL_PRIVATE_SENTINEL");
    await page.locator('[data-share-field="displayName"]').check();
    await readyHTML(page);
    return snapshot(page);
}

test("Actual private backup restores all contact fields, both images and independent preferences after reset", async ({ page }, testInfo) => {
    await open(page);
    await expand(page);
    const fields = {
        displayName: "Zoë Morgan", givenName: "Zoë", familyName: "Morgan",
        organization: "Synthetic Organization", jobTitle: "Analyst", department: "Research",
        email: "private@example.com", telephone: "+1 202 555 0100",
        streetAddress: "123 Example Street\nSuite 100", city: "Example City", region: "SC",
        postalCode: "29000", country: "US", biography: "PRIVATE_BIO <script>inert</script>\n第二行",
        conference: "Synthetic Conference"
    };
    for (const [key, value] of Object.entries(fields)) {
        await page.locator(`#${key}`).fill(value);
    }
    const links = [
        { label: "Private website", url: "https://example.com/private" },
        { label: "Public website", url: "https://example.org/?a=1&b=2" }
    ];
    for (const [index, link] of links.entries()) {
        if (index) { await page.locator("#add-link").click(); }
        await page.locator(`#link-label-${index + 1}`).fill(link.label);
        await page.locator(`#link-url-${index + 1}`).fill(link.url);
    }
    for (const field of ["displayName", "organization"]) {
        await page.locator(`[data-share-field="${field}"]`).check();
    }
    await page.locator('[data-share-link="2"]').check();
    await uploadImage(page, "profile-photo", "#005A32");
    await uploadImage(page, "organization-logo", "#FF0000");
    await page.locator("#share-profile-photo").check();
    await page.locator("#builder-theme").selectOption("professional-dark");
    await page.locator("#builder-accent").fill("#FFFFFF");
    await page.locator("#card-theme").selectOption("professional-light");
    await page.locator("#card-accent").fill("#005A32");

    const saved = await backup(page, testInfo, "original");
    expect(Object.keys(saved.value)).toEqual(["format", "version", "contact", "sharing", "images", "themes", "attribution"]);
    expect(saved.value.attribution).toEqual({ enabled: true });
    expect(saved.value.format).toBe("4o11o-profile");
    expect(saved.value.version).toBe(1);
    expect(saved.value.contact).toEqual({ ...fields, links });
    expect(saved.value.sharing).toEqual({ fields: ["displayName", "organization"], links: [1], images: ["profilePhoto"] });
    expect(saved.value.themes).toEqual({ builderTheme: "professional-dark", builderAccent: "#FFFFFF", cardTheme: "professional-light", cardAccent: "#005A32" });
    expect(Object.keys(saved.value.images)).toEqual(["profilePhoto", "organizationLogo"]);
    const originalPixels = {};
    for (const [key, image] of Object.entries(saved.value.images)) {
        expect(image.mimeType).toBe("image/png");
        expect([image.width, image.height]).toEqual([64, 32]);
        const pixels = await imagePixels(page, image.dataURL);
        const rgba = key === "profilePhoto" ? [0, 90, 50, 255] : [255, 0, 0, 255];
        expect(pixels.bytes).toEqual(Array.from({ length: 64 * 32 }, () => rgba).flat());
        originalPixels[key] = pixels;
    }
    await expect.poll(() => activeURLs(page)).toEqual([]);
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(page.locator("#displayName")).toHaveValue("");
    await expect(page.locator("#contact-preview img")).toHaveCount(0);
    expect(await page.evaluate(() => globalThis.roundTripAudit.storage)).toEqual([]);
    await page.reload();
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#displayName")).toHaveValue("");
    await page.locator("#profile-import-file").setInputFiles(saved.path);
    await reviewReady(page);
    await expect(page.locator("#profile-import-details")).toContainText("PRIVATE_BIO");
    await expect(page.locator("#displayName")).toHaveValue("");
    await expect(page.locator("#profile-import-details img")).toHaveCount(2);
    await expect(page.locator("#profile-import-details script")).toHaveCount(0);
    await confirm(page);
    await expand(page);
    for (const [key, value] of Object.entries(fields)) {
        await expect(page.locator(`#${key}`)).toHaveValue(value);
    }
    await expect(page.locator("#link-label-1")).toHaveValue(links[0].label);
    await expect(page.locator("#link-url-2")).toHaveValue(links[1].url);
    await expect(page.locator('[data-share-link="1"]')).not.toBeChecked();
    await expect(page.locator('[data-share-link="2"]')).toBeChecked();
    await expect(page.locator("#contact-preview img")).toHaveCount(2);
    await expect(page.locator("#sharing-preview img")).toHaveCount(1);
    await expect(page.locator("#sharing-preview")).not.toContainText("PRIVATE_BIO");
    await expect(page.locator("#sharing-preview")).not.toContainText("private@example.com");
    await expect(page.locator("#sharing-preview")).not.toContainText("Private website");
    await expect(page.locator("#sharing-preview")).toContainText("Public website");
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    const restored = await backup(page, testInfo, "restored");
    expect(restored.value.contact).toEqual(saved.value.contact);
    expect(restored.value.sharing).toEqual(saved.value.sharing);
    expect(restored.value.themes).toEqual(saved.value.themes);
    for (const [key, image] of Object.entries(restored.value.images)) {
        expect(await imagePixels(page, image.dataURL)).toEqual(originalPixels[key]);
    }
    expect(await readFile(saved.path)).toEqual(saved.bytes);
    await expect.poll(() => activeURLs(page)).toEqual([]);
});

test("Malicious and unsupported files preserve the entire active state and authorized download", async ({ page }) => {
    const before = await baseline(page);
    const valid = before.profile;
    const png = await raster(page, "#005A32");
    const truncated = { ...valid, images: { profilePhoto: {
        mimeType: "image/png", width: 64, height: 32,
        dataURL: "data:image/png;base64," + png.toString("base64").slice(0, 32)
    } } };
    const variants = [
        { value: Buffer.from('{"version":1,"\\u0076ersion":2}') },
        { value: Buffer.from('{"__proto__":{"polluted":true}}') },
        { value: { ...valid, version: 2 } },
        { value: { ...valid, artifactAuthorization: true } },
        { value: { ...valid, contact: { ...valid.contact, links: [{ label: "Unsafe", url: ["javascript", "alert(1)"].join(":") }] } } },
        { value: { ...valid, themes: { ...valid.themes, cardAccent: "red; background:url(example)" } } },
        { value: { ...valid, sharing: { ...valid.sharing, images: ["organizationLogo"] } } },
        { value: truncated },
        { value: Buffer.from([255, 254]) },
        { value: Buffer.alloc(5 * 1024 * 1024 + 1, 32) },
        { value: valid, name: "wrong.txt" },
        { value: valid, mime: "image/png" }
    ];
    for (const variant of variants) {
        await select(page, variant.value, variant.name, variant.mime);
        await expect(page.locator("#profile-status")).toContainText("Profile rejected");
        await expect(page.locator("#profile-import-confirm")).toBeDisabled();
        await expect(page.locator("#profile-import-review")).toBeHidden();
        expect(await snapshot(page)).toEqual(before);
        await expect(page.locator("#download-html")).toBeEnabled();
    }
    expect(await page.evaluate(() => Object.prototype.polluted)).toBeUndefined();
});

test("Cancelled and superseded asynchronous file reads cannot publish stale private reviews", async ({ page }) => {
    const before = await baseline(page);
    await page.evaluate(() => {
        const original = globalThis.File.prototype.arrayBuffer;
        const gates = new Map();
        globalThis.delayedProfileReads = gates;
        globalThis.completedProfileReads = new Set();
        globalThis.File.prototype.arrayBuffer = async function () {
            if (this.name.startsWith("delayed-")) {
                await new Promise(resolve => gates.set(this.name, resolve));
            }
            const bytes = await original.call(this);
            if (this.name.startsWith("delayed-")) {
                globalThis.completedProfileReads.add(this.name);
            }
            return bytes;
        };
    });
    async function waitForRead(name) {
        await expect.poll(() => page.evaluate(fileName => globalThis.delayedProfileReads.has(fileName), name)).toBe(true);
    }
    async function release(name) {
        await page.evaluate(fileName => {
            const gate = globalThis.delayedProfileReads.get(fileName);
            globalThis.delayedProfileReads.delete(fileName);
            gate();
        }, name);
        await expect.poll(() => page.evaluate(fileName => globalThis.completedProfileReads.has(fileName), name)).toBe(true);
    }
    const first = { ...before.profile, contact: { ...before.profile.contact, displayName: "Cancelled candidate" } };
    await select(page, first, "delayed-cancel.json");
    await waitForRead("delayed-cancel.json");
    await page.locator("#profile-import-cancel").click();
    await release("delayed-cancel.json");
    await expect(page.locator("#profile-status")).toContainText("Import cancelled");
    const second = { ...before.profile, contact: { ...before.profile.contact, displayName: "Superseded candidate" } };
    await select(page, second, "delayed-old.json");
    await waitForRead("delayed-old.json");
    const third = { ...before.profile, contact: { ...before.profile.contact, displayName: "Newest candidate" } };
    await select(page, third, "newest.json");
    await reviewReady(page);
    await release("delayed-old.json");
    await expect(page.locator("#profile-import-details")).toContainText("Newest candidate");
    await expect(page.locator("#profile-import-details")).not.toContainText("Superseded candidate");
    expect(await snapshot(page)).toEqual(before);
    await confirm(page);
    await expect(page.locator("#displayName")).toHaveValue("Newest candidate");
    await expect(page.locator("#download-html")).toBeHidden();
    await expect.poll(() => activeURLs(page)).toEqual([]);
});

test("Reimporting identical private data revokes old authorization and requires a new public review", async ({ page }, testInfo) => {
    const before = await baseline(page);
    const saved = await backup(page, testInfo, "same-profile");
    await expect.poll(() => activeURLs(page)).toEqual(before.urls);
    await page.locator("#profile-import-file").setInputFiles(saved.path);
    await reviewReady(page);
    expect(await snapshot(page)).toEqual(before);
    await confirm(page);
    expect((await snapshot(page)).profile).toEqual(before.profile);
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-acknowledge")).not.toBeChecked();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
    for (const format of ["png", "svg", "vcf", "html"]) {
        await expect(page.locator(`#download-${format}`)).toBeDisabled();
        await expect(page.locator(`#download-${format}`)).toBeHidden();
    }
    expect(await activeURLs(page)).toEqual([]);
    await readyHTML(page);
    const fresh = await page.evaluate(() => globalThis.FollowArtifactController.getReadyArtifact("html"));
    expect(fresh.url).not.toBe(before.artifact.url);
    const event = page.waitForEvent("download");
    await page.locator("#download-html").click();
    const download = await event;
    expect(download.suggestedFilename()).toBe("4o11o-contact.html");
    expect(await download.failure()).toBeNull();
    const source = (await readFile(await download.path())).toString("utf8");
    expect(source).toContain("Original Contact");
    expect(source).not.toContain("ORIGINAL_PRIVATE_SENTINEL");
    expect(source).not.toContain("4o11o-profile");
    await page.locator("#artifact-mode").selectOption("vcf");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-vcf")).toBeEnabled();
    const vcfEvent = page.waitForEvent("download");
    await page.locator("#download-vcf").click();
    const vcf = await vcfEvent;
    expect(vcf.suggestedFilename()).toBe("4o11o-contact.vcf");
    expect(await vcf.failure()).toBeNull();
    const bytes = await readFile(await vcf.path());
    expect(bytes.toString("utf8")).toBe("BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Original Contact\r\nN:;;;;\r\nEND:VCARD\r\n");
});
