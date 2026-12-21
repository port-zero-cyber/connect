import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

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
        const urls = new Set();
        const create = globalThis.URL.createObjectURL;
        const revoke = globalThis.URL.revokeObjectURL;
        globalThis.URL.createObjectURL = function (blob) {
            const url = create.call(this, blob);
            urls.add(url);
            return url;
        };
        globalThis.URL.revokeObjectURL = function (url) {
            urls.delete(url);
            return revoke.call(this, url);
        };
        globalThis.profileURLs = urls;
    });
    await page.goto(shellURL);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#editor-status")).toContainText("Draft valid");
    await expect(page.locator("#profile-backup-review")).toBeHidden();
    await expect(page.locator("#profile-download")).toBeDisabled();
    await expect(page.locator("#profile-import-confirm")).toBeDisabled();
    await expect(page.locator("#profile-import-cancel")).toBeDisabled();
    expect(await page.locator("#profile-import-file").evaluate(control =>
        control.closest(".editor-panel") === null
    )).toBe(true);
}

test.afterEach(async ({ page }) => {
    const result = observations.get(page);
    if (result) {
        expect(result.requests).toEqual([]);
        expect(result.errors).toEqual([]);
        expect(await page.context().cookies()).toEqual([]);
    }
});

async function profile(page) {
    return page.evaluate(() => globalThis.FollowProfileTransaction.captureProfile());
}

async function selectProfile(page, candidate) {
    await page.locator("#profile-import-file").setInputFiles({
        name: "candidate.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(candidate), "utf8")
    });
    await expect(page.locator("#profile-import-review")).toBeVisible();
    await expect(page.locator("#profile-import-confirm")).toBeEnabled();
}

async function readyArtifact(page) {
    await page.locator("#displayName").fill("Original Contact");
    await page.locator("#sharing-preferences summary").click();
    await page.getByLabel("Share display name", { exact: true }).check();
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
    return page.evaluate(() => globalThis.FollowArtifactController.getReadyArtifact("html"));
}

test("Private backup review gates actual download of an unfinished draft", async ({ page }) => {
    await open(page);
    await page.locator("#biography").fill("Private synthetic résumé");
    await page.locator("#profile-review-backup").click();
    await expect(page.locator("#profile-backup-review")).toBeVisible();
    await expect(page.locator("#profile-backup-details")).toContainText("Private synthetic résumé");
    await expect(page.locator("#profile-backup-details")).toContainText("Biography (private)");
    await expect(page.locator("#profile-backup-warning")).toContainText("not encrypted");
    await expect(page.locator("#profile-download")).toBeDisabled();
    const expected = await page.evaluate(() => globalThis.FollowProfileCodec.serializeProfile(
        globalThis.FollowProfileTransaction.captureProfile()
    ));
    await page.locator("#profile-backup-acknowledge").check();
    const event = page.waitForEvent("download");
    await page.locator("#profile-download").click();
    const download = await event;
    expect(download.suggestedFilename()).toBe("4o11o-profile.json");
    expect(await download.failure()).toBeNull();
    expect(await readFile(await download.path())).toEqual(Buffer.from(expected, "utf8"));
    const parsed = JSON.parse(expected);
    expect(parsed.contact.displayName).toBe("");
    expect(parsed.contact.biography).toBe("Private synthetic résumé");
    expect(parsed.sharing.fields).toEqual([]);
    expect(Object.keys(parsed)).toEqual(["format", "version", "contact", "sharing", "images", "themes", "attribution"]);
    expect(parsed.attribution).toEqual({ enabled: true });
    await expect(page.locator("#profile-backup-review")).toBeHidden();
    await expect(page.locator("#profile-download")).toBeDisabled();
    await expect.poll(() => page.evaluate(() => globalThis.profileURLs.size)).toBe(0);
});

test("Private import review and cancellation preserve public artifacts until confirmation", async ({ page }) => {
    await open(page);
    const artifact = await readyArtifact(page);
    const before = await profile(page);
    const candidate = JSON.parse(JSON.stringify(before));
    candidate.contact.displayName = "Imported Contact";
    candidate.contact.biography = "Private imported biography";
    candidate.themes.cardTheme = "monochrome";
    await selectProfile(page, candidate);
    await expect(page.locator("#profile-import-details")).toContainText("Imported Contact");
    await expect(page.locator("#profile-import-details")).toContainText("Private imported biography");
    expect(await profile(page)).toEqual(before);
    await page.locator("#profile-import-cancel").click();
    await expect(page.locator("#profile-import-review")).toBeHidden();
    expect(await profile(page)).toEqual(before);
    expect(await page.evaluate(() => globalThis.FollowArtifactController.getReadyArtifact("html"))).toEqual(artifact);
    await expect(page.locator("#download-html")).toBeEnabled();
    await selectProfile(page, candidate);
    await page.locator("#profile-import-confirm").click();
    await expect(page.locator("#profile-status")).toContainText("Profile imported locally");
    expect(await profile(page)).toEqual(candidate);
    await expect(page.locator("#sharing-preview")).toContainText("Imported Contact");
    await expect(page.locator("#sharing-preview")).not.toContainText("Private imported biography");
    await expect(page.locator("#profile-import-review")).toBeHidden();
    await expect(page.locator("#download-html")).toBeHidden();
    await expect(page.locator("#artifact-review")).toBeHidden();
    expect(await page.evaluate(() => globalThis.profileURLs.size)).toBe(0);
});

test("Draft edits invalidate reviewed backup and import, malformed files remain rejected", async ({ page }) => {
    await open(page);
    await page.locator("#displayName").fill("Original Contact");
    await page.locator("#profile-review-backup").click();
    await page.locator("#profile-backup-acknowledge").check();
    await expect(page.locator("#profile-download")).toBeEnabled();
    await page.locator("#displayName").fill("Updated Contact");
    await expect(page.locator("#profile-backup-review")).toBeHidden();
    await expect(page.locator("#profile-download")).toBeDisabled();
    const before = await profile(page);
    const candidate = JSON.parse(JSON.stringify(before));
    candidate.contact.displayName = "Unconfirmed Contact";
    await selectProfile(page, candidate);
    await page.locator("#appearance-themes summary").click();
    await page.locator("#card-theme").selectOption("professional-dark");
    await expect(page.locator("#profile-import-review")).toBeHidden();
    await expect(page.locator("#profile-import-confirm")).toBeDisabled();
    await expect(page.locator("#displayName")).toHaveValue("Updated Contact");
    const updated = await profile(page);
    await page.locator("#profile-import-file").setInputFiles({
        name: "invalid.json", mimeType: "application/json",
        buffer: Buffer.from('{"version":1,"version":2}')
    });
    await expect(page.locator("#profile-status")).toContainText("Profile rejected");
    await expect(page.locator("#profile-import-confirm")).toBeDisabled();
    expect(await profile(page)).toEqual(updated);
});

test("Reset and page lifecycle discard private profile review state", async ({ page }) => {
    await open(page);
    await page.locator("#displayName").fill("Original Contact");
    const candidate = await profile(page);
    await selectProfile(page, candidate);
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    await expect(page.locator("#displayName")).toHaveValue("");
    await expect(page.locator("#profile-import-review")).toBeHidden();
    await expect(page.locator("#profile-import-confirm")).toBeDisabled();
    await page.locator("#profile-review-backup").click();
    await page.locator("#profile-backup-acknowledge").check();
    await page.evaluate(() => globalThis.dispatchEvent(new globalThis.PageTransitionEvent("pagehide", { persisted: true })));
    await page.evaluate(() => globalThis.dispatchEvent(new globalThis.PageTransitionEvent("pageshow", { persisted: true })));
    await expect(page.locator("#profile-backup-review")).toBeHidden();
    await expect(page.locator("#profile-download")).toBeDisabled();
    await expect(page.locator("#profile-import-confirm")).toBeDisabled();
    expect(await page.evaluate(() => globalThis.FollowProfileTransaction.getState().phase)).toBe("idle");
    expect(await page.evaluate(() => globalThis.profileURLs.size)).toBe(0);
});
