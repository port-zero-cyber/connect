import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

const fixtureURL = new URL(
    "../fixtures/browser-smoke.html",
    import.meta.url
).href;

const observations = new WeakMap();

async function openBuilder(page) {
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

    await page.addInitScript(() => {
        const audit = {
            active: new Set(),
            created: 0,
            revoked: 0,
            storage: []
        };

        const create = globalThis.URL.createObjectURL;
        const revoke = globalThis.URL.revokeObjectURL;

        globalThis.URL.createObjectURL = function (blob) {
            const url = create.call(this, blob);

            audit.active.add(url);
            audit.created++;

            return url;
        };

        globalThis.URL.revokeObjectURL = function (url) {
            if (audit.active.delete(url)) {
                audit.revoked++;
            }

            return revoke.call(this, url);
        };

        const targets = [
            [
                globalThis.Storage?.prototype,
                ["setItem", "removeItem", "clear"]
            ],
            [
                globalThis.IDBFactory?.prototype,
                ["open", "deleteDatabase"]
            ],
            [
                globalThis.CacheStorage?.prototype,
                ["open", "delete"]
            ]
        ];

        for (const [prototype, methods] of targets) {
            if (!prototype) {
                continue;
            }

            for (const method of methods) {
                const original = prototype[method];

                if (typeof original !== "function") {
                    continue;
                }

                prototype[method] = function (...args) {
                    audit.storage.push(method);

                    return original.apply(this, args);
                };
            }
        }

        globalThis.artifactAudit = audit;
    });

    await page.goto(shellURL);
    await page.locator("#artifact-mode").selectOption("contact");

    await expect(page.locator("#editor-status"))
        .toContainText("Draft valid");

    await expect(page.locator("#artifact-review-button"))
        .toBeDisabled();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();

    await expect(page.locator("#artifact-output"))
        .toBeHidden();

    await page.getByLabel("Display name", { exact: true })
        .fill("Alex Morgan");

    await page.locator("#sharing-preferences summary").click();

    await page.getByLabel("Share display name", { exact: true })
        .check();
}

async function audit(page) {
    return page.evaluate(() => {
        const state = globalThis.artifactAudit;

        return {
            active: state.active.size,
            created: state.created,
            revoked: state.revoked,
            storage: [...state.storage]
        };
    });
}

async function shareEmail(page) {
    await page.locator("#contact-details summary").click();

    await page.getByLabel("Email address", { exact: true })
        .fill("alex@example.com");

    await page.getByLabel("Share email address", { exact: true })
        .check();
}

async function addLinks(page, urls) {
    await page.locator("#professional-links summary").click();

    for (const [index, url] of urls.entries()) {
        const slot = index + 1;

        if (index > 0) {
            await page.getByRole("button", {
                name: "Add link",
                exact: true
            }).click();
        }

        await page.getByLabel(`Link ${slot} label`, { exact: true })
            .fill(`Website ${slot}`);

        await page.getByLabel(`Link ${slot} URL`, { exact: true })
            .fill(url);

        await page.getByLabel(`Share link ${slot}`, { exact: true })
            .check();
    }
}

async function review(page) {
    await page.locator("#artifact-review-button").click();

    await expect(page.locator("#artifact-review")).toBeVisible();

    await expect(page.locator("#artifact-acknowledge"))
        .not.toBeChecked();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();
}

async function generate(page) {
    await page.locator("#artifact-acknowledge").check();

    await expect(page.locator("#artifact-generate"))
        .toBeEnabled();

    await page.locator("#artifact-generate").click();

    await expect(page.locator("#artifact-output"))
        .toBeVisible();

    await expect(page.locator("#artifact-status"))
        .toContainText("ready for download");
}

async function assertCleared(page) {
    await expect(page.locator("#artifact-output")).toBeHidden();
    await expect(page.locator("#artifact-review")).toBeHidden();

    await expect(page.locator("#artifact-acknowledge"))
        .not.toBeChecked();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();

    for (const format of ["png", "svg", "vcf"]) {
        await expect(page.locator(`#download-${format}`))
            .toBeDisabled();
    }

    expect(
        await page.locator("#artifact-qr-preview")
            .getAttribute("src")
    ).toBeNull();

    expect((await audit(page)).active).toBe(0);
}

async function download(page, format, filename) {
    const event = page.waitForEvent("download");

    await page.locator(`#download-${format}`).click();

    const result = await event;

    expect(result.suggestedFilename()).toBe(filename);
    expect(await result.failure()).toBeNull();

    const path = await result.path();

    expect(path).toBeTruthy();

    return readFile(path);
}

async function decodeDownloaded(page, bytes, type, expected) {
    const raster = await page.evaluate(async source => {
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

        const pixels = context.getImageData(
            0, 0, canvas.width, canvas.height
        ).data;

        let binary = "";

        for (let i = 0; i < pixels.length; i += 8192) {
            binary += String.fromCharCode(
                ...pixels.subarray(i, i + 8192)
            );
        }

        return {
            width: canvas.width,
            height: canvas.height,
            pixels: globalThis.btoa(binary)
        };
    }, `data:${type};base64,${bytes.toString("base64")}`);

    const pixels = new Uint8ClampedArray(
        Buffer.from(raster.pixels, "base64")
    );

    expect(raster.width).toBe(raster.height);
    expect(raster.width % 8).toBe(0);
    expect(raster.width).toBeLessThanOrEqual(1480);

    const size = raster.width;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const offset = (y * size + x) * 4;
            const color = pixels[offset];

            if (
                (color !== 0 && color !== 255) ||
                pixels[offset + 1] !== color ||
                pixels[offset + 2] !== color ||
                pixels[offset + 3] !== 255
            ) {
                throw new Error("Invalid QR pixel.");
            }

            if (
                x < 32 || y < 32 ||
                x >= size - 32 || y >= size - 32
            ) {
                if (color !== 255) {
                    throw new Error("QR quiet zone compromised.");
                }
            }
        }
    }

    const decoded = jsQR(
        pixels,
        size,
        size,
        { inversionAttempts: "dontInvert" }
    );

    expect(decoded).not.toBeNull();
    expect(decoded.data).toBe(expected);

    expect(Buffer.from(decoded.binaryData)).toEqual(
        Buffer.from(expected, "utf8")
    );
}

async function resetBuilder(page, confirmed) {
    page.once("dialog", dialog =>
        confirmed ? dialog.accept() : dialog.dismiss()
    );

    await page.getByRole("button", {
        name: "Reset builder",
        exact: true
    }).click();
}

test.afterEach(async ({ page }) => {
    const observed = observations.get(page);

    if (observed) {
        expect(observed.requests).toEqual([]);
        expect(observed.errors).toEqual([]);

        expect((await audit(page)).storage).toEqual([]);
        expect(page.url()).toBe(shellURL);
        expect(await page.context().cookies()).toEqual([]);
    }
});

test("Actual contact QR downloads preserve disclosed bytes across themes", async ({ page }) => {
    await openBuilder(page);
    await shareEmail(page);

    await page.getByLabel("Biography", { exact: true })
        .fill("SYNTHETIC_PRIVATE_BIOGRAPHY");

    await review(page);

    await expect(page.locator("#artifact-included"))
        .toContainText("alex@example.com");

    await expect(page.locator("#artifact-included"))
        .not.toContainText("SYNTHETIC_PRIVATE_BIOGRAPHY");

    expect((await audit(page)).active).toBe(0);

    await generate(page);

    const preview = page.locator("#artifact-qr-preview");

    await expect(preview).toBeVisible();

    const source = await preview.getAttribute("src");

    expect(source.startsWith("blob:")).toBe(true);
    expect((await audit(page)).active).toBe(2);

    await page.locator("#appearance-themes summary").click();

    await page.getByLabel("Application theme", { exact: true })
        .selectOption("professional-dark");

    await page.getByLabel("Contact card theme", { exact: true })
        .selectOption("monochrome");

    await expect(preview).toHaveAttribute("src", source);

    await expect(preview).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)"
    );

    const expected = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:Alex Morgan",
        "N:;;;;",
        "EMAIL:alex@example.com",
        "END:VCARD",
        ""
    ].join("\r\n");

    const png = await download(
        page, "png", "4o11o-contact-qr.png"
    );

    const svg = await download(
        page, "svg", "4o11o-contact-qr.svg"
    );

    expect([...png.subarray(0, 8)]).toEqual(
        [137, 80, 78, 71, 13, 10, 26, 10]
    );

    await decodeDownloaded(page, png, "image/png", expected);

    await decodeDownloaded(
        page, svg, "image/svg+xml", expected
    );

    expect(svg.toString("utf8")).not.toContain(
        "SYNTHETIC_PRIVATE_BIOGRAPHY"
    );

    expect((await audit(page)).active).toBe(2);
});

test("Website downloads contain only the reviewed destination", async ({ page }) => {
    await openBuilder(page);
    await shareEmail(page);

    await addLinks(page, [
        "https://example.com/",
        "https://example.org/profile"
    ]);

    await page.locator("#artifact-mode").selectOption("website");

    await expect(page.locator("#artifact-review-button"))
        .toBeDisabled();

    await page.locator("#artifact-website").selectOption("1");

    await review(page);

    await expect(page.locator("#artifact-included"))
        .toContainText("https://example.org/profile");

    await expect(page.locator("#artifact-included"))
        .not.toContainText("alex@example.com");

    await expect(page.locator("#artifact-excluded"))
        .toContainText("Email address");

    await generate(page);

    const png = await download(
        page, "png", "4o11o-website-qr.png"
    );

    const svg = await download(
        page, "svg", "4o11o-website-qr.svg"
    );

    for (const [bytes, type] of [
        [png, "image/png"],
        [svg, "image/svg+xml"]
    ]) {
        await decodeDownloaded(
            page, bytes, type,
            "https://example.org/profile"
        );
    }

    await page.locator("#artifact-website").selectOption("0");

    await assertCleared(page);
});

test("Capacity overflow blocks QR generation but preserves complete VCF", async ({ page }) => {
    await openBuilder(page);

    const urls = [
        "https://example.com/" + "a".repeat(1500),
        "https://example.org/" + "b".repeat(1500)
    ];

    await addLinks(page, urls);

    await review(page);

    await expect(page.locator("#artifact-capacity"))
        .toContainText("QR capacity exceeded");

    await expect(page.locator("#artifact-acknowledge"))
        .toBeDisabled();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();

    expect((await audit(page)).active).toBe(0);

    await page.locator("#artifact-mode").selectOption("vcf");

    await review(page);

    const expected = await page.evaluate(() =>
        globalThis.FollowArtifactController.getState().review.payload
    );

    await generate(page);

    await expect(page.locator("#artifact-qr-preview"))
        .toBeHidden();

    const vcf = await download(
        page, "vcf", "4o11o-contact.vcf"
    );

    expect(vcf).toEqual(Buffer.from(expected, "utf8"));

    const unfolded = vcf.toString("utf8")
        .replace(/\r\n /g, "");

    for (const url of urls) {
        expect(unfolded).toContain(`URL:${url}\r\n`);
    }

    expect(unfolded).toContain("FN:Alex Morgan\r\n");
    expect(unfolded.endsWith("END:VCARD\r\n")).toBe(true);
    expect((await audit(page)).active).toBe(1);
});

test("Disclosure edits revoke artifacts and require new authorization", async ({ page }) => {
    await openBuilder(page);
    await shareEmail(page);

    await review(page);
    await generate(page);

    await page.getByLabel("Share email address", { exact: true })
        .uncheck();

    await assertCleared(page);

    await review(page);

    await expect(page.locator("#artifact-included"))
        .not.toContainText("alex@example.com");

    await generate(page);

    await page.getByLabel("Display name", { exact: true })
        .fill("Updated Contact");

    await assertCleared(page);

    await review(page);

    await expect(page.locator("#artifact-included"))
        .toContainText("Updated Contact");

    await page.getByLabel("Email address", { exact: true })
        .fill("invalid-email");

    await assertCleared(page);

    await expect(page.locator("#artifact-review-button"))
        .toBeDisabled();
});

test("Selected image exclusions are disclosed and invalidate artifacts when changed", async ({ page }) => {
    await openBuilder(page);

    await page.locator("#photos-branding summary").click();

    const data = await page.evaluate(() => {
        const canvas = globalThis.document.createElement("canvas");

        canvas.width = 32;
        canvas.height = 32;

        canvas.getContext("2d").fillRect(0, 0, 32, 32);

        return canvas.toDataURL("image/png").split(",")[1];
    });

    await page.getByLabel("Profile photograph", { exact: true })
        .setInputFiles({
            name: "synthetic.png",
            mimeType: "image/png",
            buffer: Buffer.from(data, "base64")
        });

    await expect(page.locator("#profile-photo-status"))
        .toHaveText("Image processed locally.");

    await page.getByLabel("Share profile photograph", { exact: true })
        .check();

    await review(page);

    await expect(page.locator("#artifact-excluded"))
        .toContainText("Profile photograph");

    await generate(page);

    await page.getByRole("button", {
        name: "Remove profile photograph",
        exact: true
    }).click();

    await assertCleared(page);
});

test("Cancelled reset preserves artifacts and confirmed reset revokes them", async ({ page }) => {
    await openBuilder(page);

    await review(page);
    await generate(page);

    const source = await page.locator("#artifact-qr-preview")
        .getAttribute("src");

    await resetBuilder(page, false);

    await expect(page.locator("#artifact-qr-preview"))
        .toHaveAttribute("src", source);

    expect((await audit(page)).active).toBe(2);

    await resetBuilder(page, true);

    await assertCleared(page);

    await expect(page.locator("#artifact-mode"))
        .toHaveValue("html");

    await expect(page.locator("#artifact-review-button"))
        .toBeDisabled();

    await expect(page.getByLabel("Display name", { exact: true }))
        .toHaveValue("");

    const result = await audit(page);

    expect(result.created).toBe(result.revoked);
});

test("Pending PNG generation cannot restore artifacts after invalidation", async ({ page }) => {
    await openBuilder(page);

    await page.evaluate(() => {
        const original =
            globalThis.HTMLCanvasElement.prototype.toBlob;

        globalThis.HTMLCanvasElement.prototype.toBlob =
            function (callback, ...args) {
                return original.call(this, blob => {
                    globalThis.releaseArtifactPng = () => {
                        globalThis.HTMLCanvasElement.prototype.toBlob =
                            original;

                        callback(blob);
                    };
                }, ...args);
            };
    });

    await review(page);

    await page.locator("#artifact-acknowledge").check();
    await page.locator("#artifact-generate").click();

    await expect.poll(() => page.evaluate(() =>
        typeof globalThis.releaseArtifactPng
    )).toBe("function");

    await expect(page.locator("#artifact-status"))
        .toContainText("Processing artifact locally");

    await resetBuilder(page, true);

    await assertCleared(page);

    await page.evaluate(() => {
        globalThis.releaseArtifactPng();
    });

    await expect.poll(() => page.evaluate(() =>
        globalThis.FollowArtifactController.getState().busy
    )).toBe(false);

    await assertCleared(page);

    expect((await audit(page)).created).toBe(0);
});

test("Page lifecycle cleanup prevents stale authorization restoration", async ({ page }) => {
    await openBuilder(page);

    await review(page);
    await generate(page);

    await page.evaluate(() => {
        globalThis.dispatchEvent(
            new globalThis.PageTransitionEvent("pagehide", {
                persisted: true
            })
        );
    });

    await assertCleared(page);

    await page.evaluate(() => {
        globalThis.dispatchEvent(
            new globalThis.PageTransitionEvent("pageshow", {
                persisted: true
            })
        );
    });

    await assertCleared(page);

    await expect(page.locator("#artifact-review-button"))
        .toBeEnabled();

    await review(page);
    await generate(page);

    // Also exercise genuine navigation and history traversal.
    await page.goto(fixtureURL);
    await page.goBack();

    await expect(page).toHaveURL(shellURL);

    await assertCleared(page);

    expect((await audit(page)).active).toBe(0);
});
