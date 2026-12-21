import { test, expect } from "@playwright/test";

const shellURL = new URL("../../create/index.html", import.meta.url).href;
const observed = new WeakMap();

test.describe.configure({ timeout: 90000 });

async function open(page) {
    const requests = [];
    const errors = [];
    observed.set(page, { requests, errors });
    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(shellURL);
    await page.locator("#more-tools > summary").click();
    await expect(page.locator("#editor-status")).toContainText("Draft valid");
    await page.locator("#displayName").fill("Original Contact");
    await page.locator("#sharing-preferences summary").click();
    await page.locator('[data-share-field="displayName"]').check();
    await page.locator("#artifact-mode").selectOption("html");
    await page.locator("#artifact-review-button").click();
    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();
    await expect(page.locator("#download-html")).toBeEnabled();
}

test.afterEach(async ({ page }) => {
    const result = observed.get(page);
    if (result) {
        expect(result.requests).toEqual([]);
        expect(result.errors).toEqual([]);
        expect(await page.context().cookies()).toEqual([]);
    }
});

async function snapshot(page) {
    return page.evaluate(() => ({
        profile: globalThis.FollowProfileTransaction.captureProfile(),
        artifact: globalThis.FollowArtifactController.getReadyArtifact("html")
    }));
}

async function prepareReplacement(page, name = "Imported Contact") {
    return page.evaluate(async displayName => {
        const transaction = globalThis.FollowProfileTransaction;
        const profile = JSON.parse(JSON.stringify(transaction.captureProfile()));
        profile.contact.displayName = displayName;
        const file = new globalThis.File([JSON.stringify(profile)], "candidate.json", {
            type: "application/json"
        });
        const prepared = await transaction.prepare(file);
        return prepared?.contact.displayName;
    }, name);
}

async function candidateWithImage(page) {
    return page.evaluate(() => {
        const p = JSON.parse(JSON.stringify(globalThis.FollowProfileTransaction.captureProfile()));
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 8;
        const context = canvas.getContext("2d");
        context.fillStyle = "#005A32";
        context.fillRect(0, 0, 16, 8);
        p.images.profilePhoto = {
            mimeType: "image/png", width: 16, height: 8,
            dataURL: canvas.toDataURL("image/png")
        };
        p.sharing.images = ["profilePhoto"];
        return p;
    });
}

async function prepare(page, profile) {
    return page.evaluate(async value => {
        const transaction = globalThis.FollowProfileTransaction;
        const file = new globalThis.File([JSON.stringify(value)], "candidate.json", {
            type: "application/json"
        });
        return transaction.prepare(file);
    }, profile);
}

async function commit(page) {
    return page.evaluate(() => {
        const transaction = globalThis.FollowProfileTransaction;
        return transaction.commit(transaction.getState().candidate, true);
    });
}

test("Prepared profile restores private data, image pixels, sharing and independent themes", async ({ page }) => {
    await open(page);
    const before = await snapshot(page);
    const profile = await candidateWithImage(page);
    profile.contact.displayName = "Zoë Imported";
    profile.contact.biography = "Private résumé\n第二行";
    profile.contact.email = "private@example.com";
    profile.contact.links = [
        { label: "Private", url: "https://example.com/" },
        { label: "Public", url: "https://example.org/" }
    ];
    profile.sharing.fields = ["displayName"];
    profile.sharing.links = [1];
    profile.themes.builderTheme = "professional-dark";
    profile.themes.builderAccent = "#FFFFFF";
    profile.themes.cardTheme = "professional-light";
    profile.themes.cardAccent = "#005A32";

    const prepared = await prepare(page, profile);
    expect(await snapshot(page)).toEqual(before);
    expect(prepared.contact.biography).toBe(profile.contact.biography);

    expect(await commit(page)).toBe(true);
    const after = await snapshot(page);
    expect(after.profile).toEqual(prepared);
    expect(after.artifact).toBeNull();
    await expect(page.locator("#artifact-output")).toBeHidden();
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#sharing-preview")).toContainText("Zoë Imported");
    await expect(page.locator('#sharing-preview a[href="https://example.org/"]'))
        .toHaveText("Public");
    await expect(page.locator("#sharing-preview")).not.toContainText("private@example.com");
    await expect(page.locator("#sharing-preview")).not.toContainText("Private résumé");
    await expect(page.locator("#sharing-preview")).not.toContainText("https://example.com/");
    const photo = page.locator("#sharing-preview img");
    await expect(photo).toHaveCount(1);
    await expect.poll(() => photo.evaluate(image => image.naturalWidth)).toBe(16);
    expect(await photo.evaluate(image => {
        const canvas = globalThis.document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 8;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        return [...context.getImageData(0, 0, 1, 1).data];
    })).toEqual([0, 90, 50, 255]);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(24, 24, 27)");
    await expect(page.locator("#sharing-preview")).toHaveCSS("background-color", "rgb(241, 245, 249)");
    expect(await page.evaluate(() => globalThis.FollowProfileTransaction.getState().phase)).toBe("idle");
});

test("Rejected and cancelled profile preparation preserve the active authorized artifact", async ({ page }) => {
    await open(page);
    const before = await snapshot(page);
    const profile = await candidateWithImage(page);
    // A valid PNG signature and IHDR prefix is not a complete image.
    profile.images.profilePhoto.dataURL = profile.images.profilePhoto.dataURL.slice(0, 22 + 32);
    await expect(prepare(page, profile)).rejects.toThrow(/PNG|image/i);
    expect(await snapshot(page)).toEqual(before);
    expect(await prepareReplacement(page)).toBe("Imported Contact");
    expect(await snapshot(page)).toEqual(before);
    await page.evaluate(() => globalThis.FollowProfileTransaction.cancel());
    expect(await snapshot(page)).toEqual(before);
    await expect(page.locator("#download-html")).toBeEnabled();
    expect(await page.evaluate(() => globalThis.FollowProfileTransaction.getState().phase)).toBe("idle");
});

test("Invalid and oversized profile files cannot replace the active draft", async ({ page }) => {
    await open(page);
    const before = await snapshot(page);
    const outcomes = await page.evaluate(async () => {
        const transaction = globalThis.FollowProfileTransaction;
        const files = [
            new globalThis.File(["{"], "bad.json", { type: "application/json" }),
            new globalThis.File(['{"version":1,"version":2}'], "duplicate.json", { type: "application/json" }),
            new globalThis.File(["{}"], "wrong.txt", { type: "text/plain" }),
            new globalThis.File(["x".repeat(5 * 1024 * 1024 + 1)], "large.json", { type: "application/json" })
        ];
        const rejected = [];
        for (const file of files) {
            try {
                await transaction.prepare(file);
                rejected.push(false);
            } catch {
                rejected.push(true);
            }
        }
        return rejected;
    });
    expect(outcomes).toEqual([true, true, true, true]);
    expect(await snapshot(page)).toEqual(before);
    await expect(page.locator("#download-html")).toBeEnabled();

    await page.locator("#contact-details summary").click();
    await page.locator("#email").fill("invalid-email");
    await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
    await expect(prepare(page, { format: "unknown" })).rejects.toThrow();
    await expect(page.locator("#email")).toHaveValue("invalid-email");
    await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#displayName")).toHaveValue("Original Contact");
    await prepare(page, before.profile);
    expect(await commit(page)).toBe(true);
    await expect(page.locator("#email")).toHaveValue("");
    await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "false");
});

test("Component failure rolls back before artifact authorization is invalidated", async ({ page }) => {
    await open(page);
    const before = await snapshot(page);
    const profile = await candidateWithImage(page);
    profile.contact.displayName = "Replacement Contact";
    profile.themes.cardAccent = "#005A32";
    await prepare(page, profile);
    const result = await page.evaluate(() => {
        const transaction = globalThis.FollowProfileTransaction;
        const original = globalThis.getComputedStyle;
        let injected = false;
        globalThis.getComputedStyle = function (target, ...args) {
            if (target.id === "contact-preview" && !injected) {
                injected = true;
                throw new Error("Synthetic restoration failure");
            }
            return original.call(this, target, ...args);
        };
        try {
            transaction.commit(transaction.getState().candidate, true);
            return { injected, rejected: false };
        } catch (error) {
            return { injected, rejected: true, message: error.message };
        } finally {
            globalThis.getComputedStyle = original;
        }
    });
    expect(result).toEqual({
        injected: true, rejected: true, message: "Synthetic restoration failure"
    });
    expect(await snapshot(page)).toEqual(before);
    await expect(page.locator("#displayName")).toHaveValue("Original Contact");
    await expect(page.locator("#sharing-preview")).toContainText("Original Contact");
    await expect(page.locator("#sharing-preview img")).toHaveCount(0);
    await expect(page.locator("#download-html")).toBeEnabled();
    await expect(page.locator("#card-accent")).toHaveValue("");
});

test("Superseded preparations and stale confirmations cannot restore a profile", async ({ page }) => {
    await open(page);
    const before = await snapshot(page);
    const result = await page.evaluate(async () => {
        const transaction = globalThis.FollowProfileTransaction;
        function file(name) {
            const profile = JSON.parse(JSON.stringify(transaction.captureProfile()));
            profile.contact.displayName = name;
            return new globalThis.File([JSON.stringify(profile)], "candidate.json", {
                type: "application/json"
            });
        }
        const a = transaction.prepare(file("First"));
        const b = transaction.prepare(file("Second"));
        const [first, second] = await Promise.all([a, b]);
        let staleRejected = false;
        let confirmationRejected = false;
        try { transaction.commit(first, true); } catch { staleRejected = true; }
        try { transaction.commit(second, false); } catch { confirmationRejected = true; }
        return { first, second: second.contact.displayName, staleRejected, confirmationRejected };
    });
    expect(result).toEqual({ first: null, second: "Second", staleRejected: true, confirmationRejected: true });
    expect(await snapshot(page)).toEqual(before);
    // Reset through the ordinary confirmed application pathway.
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#reset-builder").click();
    expect(await page.evaluate(() => globalThis.FollowProfileTransaction.getState().phase)).toBe("idle");
    await expect(page.locator("#displayName")).toHaveValue("");
    await expect(page.locator("#download-html")).toBeHidden();
    expect(await prepareReplacement(page, "Never restored")).toBe("Never restored");
    await page.evaluate(() => globalThis.dispatchEvent(new globalThis.PageTransitionEvent("pagehide")));
    expect(await page.evaluate(() => globalThis.FollowProfileTransaction.getState().phase)).toBe("idle");
});

test("Unfinished profiles preserve independent sharing preferences and compact link indexes", async ({ page }) => {
    await open(page);
    const profile = await candidateWithImage(page);
    profile.contact.displayName = "";
    profile.contact.links = [
        { label: "First", url: "https://example.com/" },
        { label: "Second", url: "https://example.org/" },
        { label: "Third", url: "https://example.net/" }
    ];
    profile.sharing.fields = ["displayName", "email"];
    profile.sharing.links = [2];
    const prepared = await prepare(page, profile);
    expect(await commit(page)).toBe(true);
    expect((await snapshot(page)).profile).toEqual(prepared);
    expect(await page.evaluate(() => globalThis.FollowDisclosure.getSelectedContact())).toBeNull();
    await page.locator("#professional-links summary").click();
    await page.locator('[data-link-row="2"] [data-remove-link]').click();
    const compact = (await snapshot(page)).profile;
    expect(compact.contact.links.map(link => link.label)).toEqual(["First", "Third"]);
    expect(compact.sharing.links).toEqual([1]);
    expect(compact.sharing.images).toEqual(["profilePhoto"]);
    const next = await prepare(page, compact);
    expect(await commit(page)).toBe(true);
    expect((await snapshot(page)).profile).toEqual(next);
    await expect(page.locator('[data-link-row="2"] [data-share-link]')).toBeChecked();
    await expect(page.locator('[data-link-row="3"]')).toBeHidden();
    await page.locator("#displayName").fill("Now Shared");
    await expect(page.locator('#sharing-preview a[href="https://example.net/"]'))
        .toHaveText("Third");
    await expect(page.locator("#sharing-preview")).not.toContainText("https://example.com/");
    await expect(page.locator("#sharing-preview img")).toHaveCount(1);
});
