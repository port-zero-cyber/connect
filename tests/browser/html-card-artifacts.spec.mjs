import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const shellURL = new URL(
    "../../create/index.html",
    import.meta.url
).href;

const observations = new WeakMap();

test.describe.configure({ timeout: 90000 });

async function openBuilder(page) {
    const requests = [];
    const errors = [];
    const context = page.context();

    observations.set(page, { requests, errors });

    context.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await context.route(/^https?:\/\//i, route => route.abort());

    function observeErrors(target) {
        target.on("pageerror", error => {
            errors.push(error.message);
        });
    }

    observeErrors(page);
    context.on("page", observeErrors);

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

        globalThis.htmlArtifactAudit = audit;
    });

    await page.goto(shellURL);

    await expect(page.locator("#editor-status"))
        .toContainText("Draft valid");

    const summaries = await page.locator(
        ".editor-panel details > summary"
    ).all();

    for (const summary of summaries) {
        const closed = await summary.evaluate(element =>
            !element.parentElement.open
        );

        if (closed) {
            await summary.click();
        }
    }

    await page.locator("#displayName").fill("Alex Morgan");

    await page.getByLabel("Share display name", {
        exact: true
    }).check();

    await page.locator("#artifact-mode").selectOption("html");

    await expect(page.locator("#download-html")).toBeHidden();
    await expect(page.locator("#artifact-generate")).toBeDisabled();
}

async function audit(page) {
    return page.evaluate(() => {
        const state = globalThis.htmlArtifactAudit;

        return {
            active: state.active.size,
            created: state.created,
            revoked: state.revoked,
            storage: [...state.storage]
        };
    });
}

test.afterEach(async ({ page }) => {
    const result = observations.get(page);

    if (result) {
        expect(result.requests).toEqual([]);
        expect(result.errors).toEqual([]);
        expect((await audit(page)).storage).toEqual([]);
        expect(await page.context().cookies()).toEqual([]);
    }
});

async function shareField(page, field, value) {
    await page.locator(`#${field}`).fill(value);

    await page.locator(
        `[data-share-field="${field}"]`
    ).check();
}

async function addWebsite(page, slot, label, url) {
    if (slot > 1) {
        await page.getByRole("button", {
            name: "Add link",
            exact: true
        }).click();
    }

    await page.getByLabel(`Link ${slot} label`, {
        exact: true
    }).fill(label);

    await page.getByLabel(`Link ${slot} URL`, {
        exact: true
    }).fill(url);

    await page.getByLabel(`Share link ${slot}`, {
        exact: true
    }).check();
}

async function raster(page, color) {
    const encoded = await page.evaluate(fill => {
        const canvas = globalThis.document.createElement("canvas");

        canvas.width = 64;
        canvas.height = 32;

        const context = canvas.getContext("2d");

        context.fillStyle = fill;
        context.fillRect(0, 0, canvas.width, canvas.height);

        return canvas.toDataURL("image/png").split(",")[1];
    }, color);

    return Buffer.from(encoded, "base64");
}

async function uploadImage(page, id, color) {
    await page.locator(`#${id}`).setInputFiles({
        name: "synthetic.png",
        mimeType: "image/png",
        buffer: await raster(page, color)
    });

    await expect(page.locator(`#${id}-status`))
        .toHaveText("Image processed locally.");
}

async function review(page) {
    await page.locator("#artifact-review-button").click();

    await expect(page.locator("#artifact-review")).toBeVisible();

    await expect(page.locator("#artifact-acknowledge"))
        .not.toBeChecked();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();

    await expect(page.locator("#download-html")).toBeHidden();

    return page.evaluate(() =>
        globalThis.FollowArtifactController.getState().review.payload
    );
}

async function generate(page) {
    await page.locator("#artifact-acknowledge").check();

    await expect(page.locator("#artifact-generate"))
        .toBeEnabled();

    await page.locator("#artifact-generate").click();

    await expect(page.locator("#download-html")).toBeVisible();
    await expect(page.locator("#download-html")).toBeEnabled();

    await expect(page.locator("#artifact-qr-preview")).toBeHidden();

    for (const format of ["png", "svg", "vcf"]) {
        await expect(page.locator(`#download-${format}`))
            .toBeHidden();
    }

    expect((await audit(page)).active).toBe(1);
}

async function downloadCard(page, testInfo, payload, name) {
    const event = page.waitForEvent("download");

    await page.locator("#download-html").click();

    const download = await event;

    expect(download.suggestedFilename())
        .toBe("4o11o-contact.html");

    expect(await download.failure()).toBeNull();

    const path = testInfo.outputPath(`${name}.html`);

    await download.saveAs(path);

    const bytes = await readFile(path);

    expect(bytes).toEqual(Buffer.from(payload, "utf8"));

    const exported = await page.context().newPage();

    await exported.goto(pathToFileURL(path).href);

    return {
        exported,
        source: bytes.toString("utf8")
    };
}

async function assertCleared(page) {
    await expect(page.locator("#artifact-review")).toBeHidden();
    await expect(page.locator("#artifact-output")).toBeHidden();
    await expect(page.locator("#download-html")).toBeHidden();
    await expect(page.locator("#download-html")).toBeDisabled();

    await expect(page.locator("#artifact-acknowledge"))
        .not.toBeChecked();

    await expect(page.locator("#artifact-generate"))
        .toBeDisabled();

    expect((await audit(page)).active).toBe(0);
}

async function assertDocumentSecurity(exported) {
    const result = await exported.evaluate(() => {
        const doc = globalThis.document;

        const allowedTags = new Set([
            "HTML", "HEAD", "META", "TITLE", "STYLE",
            "BODY", "MAIN", "ARTICLE", "DIV", "IMG",
            "H1", "H2", "DL", "DT", "DD", "SECTION",
            "UL", "LI", "A", "SPAN", "P"
        ]);

        const elements = [...doc.querySelectorAll("*")];

        return {
            unexpected: elements
                .filter(element => !allowedTags.has(element.tagName))
                .map(element => element.tagName),

            handlers: elements.flatMap(element =>
                [...element.attributes]
                    .filter(attribute => /^on/i.test(attribute.name))
                    .map(attribute => attribute.name)
            ),

            sources: [...doc.querySelectorAll("[src]")]
                .map(element => ({
                    tag: element.tagName,
                    src: element.getAttribute("src")
                })),

            links: [...doc.querySelectorAll("[href]")]
                .map(element => ({
                    tag: element.tagName,
                    href: element.getAttribute("href"),
                    tabIndex: element.getAttribute("tabindex")
                })),

            csp: doc.querySelector(
                'meta[http-equiv="Content-Security-Policy"]'
            )?.content,

            css: [...doc.querySelectorAll("style")]
                .map(element => element.textContent).join("\n"),

            referrer: doc.querySelector(
                'meta[name="referrer"]'
            )?.content,

            refresh: doc.querySelectorAll(
                'meta[http-equiv="refresh" i]'
            ).length
        };
    });

    expect(result.unexpected).toEqual([]);
    expect(result.handlers).toEqual([]);
    expect(result.refresh).toBe(0);
    expect(result.referrer).toBe("no-referrer");

    expect(result.csp).toBe(
        "default-src 'none'; script-src 'none'; " +
        "style-src 'unsafe-inline'; img-src data:; " +
        "connect-src 'none'; object-src 'none'; " +
        "base-uri 'none'; form-action 'none'"
    );

    expect(result.css).not.toMatch(/url\s*\(|@import/i);

    for (const item of result.sources) {
        expect(item.tag).toBe("IMG");
        expect(item.src).toMatch(/^data:image\/png;base64,/);
    }

    for (const item of result.links) {
        expect(item.tag).toBe("A");
        expect(item.tabIndex).toBe("0");
        expect(item.href).toMatch(/^https?:\/\//i);
    }
}

test("Downloaded HTML preserves selected contact fields and images only", async ({ page }, testInfo) => {
    await openBuilder(page);

    await page.locator("#displayName").fill("Zoë Morgan");

    await shareField(page, "email", "zoe@example.com");
    await shareField(page, "organization", "Synthetic Organization");
    await shareField(page, "streetAddress", "123 Example Street\nSuite 100");

    await page.locator("#biography")
        .fill("SYNTHETIC_PRIVATE_BIOGRAPHY");

    await addWebsite(
        page, 1, "Professional website",
        "https://example.com/?a=1&b=2"
    );

    await uploadImage(page, "profile-photo", "#005A32");
    await uploadImage(page, "organization-logo", "#FF0000");

    await page.getByLabel("Share profile photograph", {
        exact: true
    }).check();

    const images = await page.evaluate(() => ({
        selected: globalThis.FollowContactImages.getSelectedImages(),
        private: globalThis.FollowContactImages.getPrivateImages()
    }));

    expect(Object.keys(images.selected)).toEqual(["profilePhoto"]);

    const payload = await review(page);

    await expect(page.locator("#artifact-included"))
        .toContainText("Profile photograph");

    await expect(page.locator("#artifact-included"))
        .not.toContainText("Organization logo");

    expect((await audit(page)).active).toBe(0);

    await generate(page);

    const { exported, source } = await downloadCard(
        page, testInfo, payload, "selected-contact"
    );

    try {
        await expect(exported.locator("h1")).toHaveText("Zoë Morgan");

        await expect(exported.locator("main"))
            .toContainText("zoe@example.com");

        await expect(exported.locator("main"))
            .toContainText("Synthetic Organization");

        await expect(exported.locator("main"))
            .toContainText("123 Example Street");

        await expect(exported.locator("main"))
            .toContainText("Suite 100");

        const link = exported.getByRole("link", {
            name: "Professional website",
            exact: true
        });

        await expect(link).toHaveAttribute(
            "href", "https://example.com/?a=1&b=2"
        );

        await expect(exported.locator("img")).toHaveCount(1);

        const photo = exported.getByAltText("Profile photograph");

        await expect(photo).toHaveAttribute(
            "src", images.selected.profilePhoto.dataURL
        );

        await expect.poll(() => photo.evaluate(element => [
            element.naturalWidth, element.naturalHeight
        ])).toEqual([64, 32]);

        expect(source).not.toContain("SYNTHETIC_PRIVATE_BIOGRAPHY");

        expect(source).not.toContain(
            images.private.organizationLogo.dataURL
        );

        await expect(exported.locator("main"))
            .toContainText("readable, unencrypted information");

        await assertDocumentSecurity(exported);
    } finally {
        await exported.close();
    }
});

test("Downloaded HTML renders hostile text as inert content", async ({ page }, testInfo) => {
    await openBuilder(page);

    const name = '<script>alert("synthetic")</script>';
    const biography = '<img src="https://example.com/hidden.png" onerror="alert(1)">';

    await page.locator("#displayName").fill(name);
    await shareField(page, "biography", biography);

    await addWebsite(
        page, 1, 'Example "<unsafe>"',
        "https://example.com/?x=1&y=2"
    );

    const payload = await review(page);

    await generate(page);

    const { exported } = await downloadCard(
        page, testInfo, payload, "hostile-text"
    );

    try {
        await expect(exported.locator("h1")).toHaveText(name);

        await expect(exported.locator("dd"))
            .toHaveText(biography);

        await expect(exported.locator("script")).toHaveCount(0);
        await expect(exported.locator("img")).toHaveCount(0);

        const link = exported.getByRole("link", {
            name: 'Example "<unsafe>"',
            exact: true
        });

        await expect(link).toHaveAttribute(
            "href", "https://example.com/?x=1&y=2"
        );

        await expect(link).toHaveAttribute(
            "rel", "noopener noreferrer"
        );

        await expect(link).toHaveAttribute(
            "referrerpolicy", "no-referrer"
        );

        await assertDocumentSecurity(exported);

        await expect(link).toHaveAttribute("tabindex", "0");

        await exported.bringToFront();
        await exported.keyboard.press("Tab");

        await expect(link).toBeFocused();

        await expect(link).toHaveCSS("outline-style", "solid");
        await expect(link).toHaveCSS("outline-width", "3px");
    } finally {
        await exported.close();
    }
});

test("Downloaded HTML matches all card palettes and valid custom accents", async ({ page }, testInfo) => {
    await openBuilder(page);
    await shareField(page, "email", "alex@example.com");

    const presets = [
        ["default", ""],
        ["professional-light", ""],
        ["professional-dark", ""],
        ["monochrome", ""],
        ["default", "#005A32"]
    ];

    for (const [index, [theme, accent]] of presets.entries()) {
        await page.locator("#card-theme").selectOption(theme);
        await page.locator("#card-accent").fill(accent);

        const colors = await page.evaluate(() => {
            const doc = globalThis.document;

            const preview = doc.getElementById("sharing-preview");

            const style = element =>
                globalThis.getComputedStyle(element);

            return {
                background: style(preview).backgroundColor,
                name: style(
                    preview.querySelector(".preview-name")
                ).color,
                detail: style(preview.querySelector("dd")).color,
                label: style(preview.querySelector("dt")).color
            };
        });

        const payload = await review(page);

        await generate(page);

        const { exported } = await downloadCard(
            page, testInfo, payload, `theme-${index}`
        );

        try {
            await expect(exported.locator("article"))
                .toHaveAttribute("data-theme", theme);

            await expect(exported.locator("main"))
                .toHaveCSS("background-color", colors.background);

            await expect(exported.locator("h1"))
                .toHaveCSS("color", colors.name);

            await expect(exported.locator("dd"))
                .toHaveCSS("color", colors.detail);

            await expect(exported.locator("dt"))
                .toHaveCSS("color", colors.label);

            await exported.setViewportSize({
                width: 320,
                height: 720
            });

            expect(await exported.evaluate(() =>
                globalThis.document.documentElement.scrollWidth <=
                globalThis.innerWidth
            )).toBe(true);

            await assertDocumentSecurity(exported);
        } finally {
            await exported.close();
        }
    }

    const before = await page.evaluate(() =>
        globalThis.FollowArtifactController.getReadyArtifact("html")
    );

    await page.locator("#builder-theme")
        .selectOption("professional-dark");

    await expect(page.locator("#download-html")).toBeEnabled();

    expect(await page.evaluate(() =>
        globalThis.FollowArtifactController.getReadyArtifact("html")
    )).toEqual(before);

    await page.locator("#card-accent").fill("#262626");

    await assertCleared(page);
});

test("HTML disclosure changes and image replacement revoke authorization", async ({ page }) => {
    await openBuilder(page);

    await shareField(page, "email", "alex@example.com");

    await uploadImage(page, "profile-photo", "#005A32");

    await page.getByLabel("Share profile photograph", {
        exact: true
    }).check();

    await review(page);
    await generate(page);

    await page.getByLabel("Share email address", {
        exact: true
    }).uncheck();

    await assertCleared(page);

    await review(page);
    await generate(page);

    await uploadImage(page, "profile-photo", "#FF0000");

    await assertCleared(page);

    await review(page);
    await generate(page);

    await page.locator("#displayName").fill("Updated Contact");

    await assertCleared(page);

    await review(page);
    await generate(page);

    await page.locator("#artifact-mode").selectOption("vcf");

    await assertCleared(page);

    const result = await audit(page);

    expect(result.created).toBe(result.revoked);
});

test("HTML reset and page lifecycle release all temporary resources", async ({ page }) => {
    await openBuilder(page);

    await review(page);
    await generate(page);

    page.once("dialog", dialog => dialog.dismiss());

    await page.locator("#reset-builder").click();

    await expect(page.locator("#download-html")).toBeEnabled();

    expect((await audit(page)).active).toBe(1);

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

    await page.locator("#artifact-mode").selectOption("html");

    await review(page);
    await generate(page);

    page.once("dialog", dialog => dialog.accept());

    await page.locator("#reset-builder").click();

    await assertCleared(page);

    await expect(page.locator("#displayName")).toHaveValue("");

    const result = await audit(page);

    expect(result.created).toBe(result.revoked);
});

test("HTML remains complete when selected information exceeds QR capacity", async ({ page }, testInfo) => {
    await openBuilder(page);

    const first = "https://example.com/" + "a".repeat(1500);
    const second = "https://example.org/" + "b".repeat(1500);

    await addWebsite(page, 1, "First website", first);
    await addWebsite(page, 2, "Second website", second);

    await page.locator("#artifact-mode").selectOption("contact");

    await review(page);

    await expect(page.locator("#artifact-capacity"))
        .toContainText("QR capacity exceeded");

    await expect(page.locator("#artifact-acknowledge"))
        .toBeDisabled();

    await page.locator("#artifact-mode").selectOption("html");

    const payload = await review(page);

    await expect(page.locator("#artifact-capacity"))
        .toContainText("HTML is not limited by QR capacity");

    await generate(page);

    const { exported, source } = await downloadCard(
        page, testInfo, payload, "oversized-qr-contact"
    );

    try {
        await expect(exported.getByRole("link", {
            name: "First website",
            exact: true
        })).toHaveAttribute("href", first);

        await expect(exported.getByRole("link", {
            name: "Second website",
            exact: true
        })).toHaveAttribute("href", second);

        expect(source).toContain(first);
        expect(source).toContain(second);

        await assertDocumentSecurity(exported);
    } finally {
        await exported.close();
    }
});
