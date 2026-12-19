import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { TextEncoder } from "node:util";
import { Blob } from "node:buffer";

function fixture() {
    const live = new Map();
    const revoked = [];

    let urlCount = 0;
    let failAt = null;
    let holdPng = false;
    let releasePng = null;
    let pngCalls = 0;

    class FixtureURL extends URL {
        static createObjectURL(blob) {
            urlCount++;

            if (urlCount === failAt) {
                throw new Error("Synthetic URL creation failure");
            }

            const url = `blob:synthetic-${urlCount}`;

            live.set(url, blob);

            return url;
        }

        static revokeObjectURL(url) {
            revoked.push(url);
            live.delete(url);
        }
    }

    const context = createContext({
        window: {},
        URL: FixtureURL,
        TextEncoder,
        Blob,
        selectedJson: "null",
        imageJson: "{}"
    });

    function load(path) {
        runInContext(
            readFileSync(
                new URL(`../../${path}`, import.meta.url),
                "utf8"
            ),
            context
        );
    }

    load("assets/js/contact-model.js");

    runInContext(`
        window.FollowDisclosure = {
            getSelectedContact() {
                return JSON.parse(selectedJson);
            }
        };

        window.FollowContactImages = {
            getSelectedImages() {
                return JSON.parse(imageJson);
            }
        };

        window.FollowContactEditor = {
            getValidatedContact() {
                throw new Error("Private draft access prohibited");
            }
        };
    `, context);

    load("assets/js/vcard-serializer.js");
    load("assets/vendor/qrcodegen-v1.8.0-es6.js");

    runInContext("window.qrcodegen = qrcodegen;", context);

    load("assets/js/qr-encoder.js");

    function artifact(qr, format) {
        return {
            filename: `4o11o-${qr.mode}-qr.${format}`,
            blob: new Blob([qr.payload], {
                type: format === "png"
                    ? "image/png"
                    : "image/svg+xml"
            })
        };
    }

    // Controlled generator double tests lifecycle ownership.
    // Actual PNG/SVG encoding is verified separately.

    context.window.FollowArtifactGenerator = {
        createSvg(qr) {
            return artifact(qr, "svg");
        },

        createPng(qr) {
            pngCalls++;

            const result = artifact(qr, "png");

            if (!holdPng) {
                return Promise.resolve(result);
            }

            return new Promise(resolve => {
                releasePng = () => resolve(result);
            });
        },

        createVcf() {
            return {
                filename: "4o11o-contact.vcf",
                blob: new Blob([
                    context.window.FollowVCardSerializer
                        .serializeSelectedContact()
                ], {
                    type: "text/vcard;charset=utf-8"
                })
            };
        }
    };

    load("assets/js/artifact-controller.js");

    return {
        controller: context.window.FollowArtifactController,
        live,
        revoked,

        select(contact) {
            context.selectedJson = JSON.stringify(contact);
        },

        selectImages(selection) {
            context.imageJson = JSON.stringify(selection);
        },

        pausePng() {
            holdPng = true;
        },

        finishPng() {
            assert.equal(typeof releasePng, "function");

            holdPng = false;
            releasePng();
        },

        failSecondUrl() {
            failAt = 2;
        },

        pngCalls() {
            return pngCalls;
        }
    };
}

function authorize(f, mode = "contact", index = null) {
    const review = f.controller.review(mode, index);

    f.controller.authorize(review, true);

    return review;
}

test("Unavailable selections and unauthorized generation fail closed", async () => {
    const f = fixture();
    const c = f.controller;

    assert.equal(c.getState().phase, "unavailable");

    assert.throws(
        () => c.review("contact"),
        /validated sharing selection/
    );

    await assert.rejects(
        () => c.generate(),
        /authorization required/
    );

    assert.equal(f.live.size, 0);
    assert.equal(c.getReadyArtifact("png"), null);
});

test("Exact review identity and explicit acknowledgment are required", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "Alex Morgan",
        email: "alex@example.com",
        links: [{
            label: "Professional website",
            url: "https://example.com/"
        }]
    });

    f.selectImages({ profilePhoto: {} });

    const review = c.review("contact");

    assert.equal(c.getState().phase, "review-required");
    assert.ok(review.payload.includes("alex@example.com"));
    assert.ok(review.excluded.includes("Custom website labels"));
    assert.ok(review.excluded.includes("Profile photograph"));

    assert.ok(Object.isFrozen(review));
    assert.ok(Object.isFrozen(review.included));
    assert.ok(Object.isFrozen(review.excluded));

    assert.throws(
        () => c.authorize({ ...review }, true),
        /acknowledgment required/
    );

    assert.throws(
        () => c.authorize(review, false),
        /acknowledgment required/
    );

    await assert.rejects(() => c.generate());

    c.authorize(review, true);

    assert.equal(c.getState().phase, "authorized");
    assert.equal(f.live.size, 0);
});

test("Website review represents only the selected destination", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "Alex Morgan",
        email: "alex@example.com",
        links: [
            {
                label: "First",
                url: "https://example.com/"
            },
            {
                label: "Second",
                url: "https://example.org/"
            }
        ]
    });

    assert.throws(() => c.review("website", 2));

    const review = authorize(f, "website", 1);

    assert.equal(review.payload, "https://example.org/");
    assert.equal(review.included.length, 1);
    assert.equal(review.included[0].value, review.payload);

    assert.ok(review.excluded.includes("Email address"));
    assert.ok(
        review.excluded.includes("Other selected website URLs")
    );

    assert.equal(await c.generate(), true);

    const png = c.getReadyArtifact("png");

    assert.equal(
        await f.live.get(png.url).text(),
        "https://example.org/"
    );
});

test("Authorized QR artifacts publish together and revoke on invalidation", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    authorize(f);

    assert.equal(await c.generate(), true);
    assert.equal(c.getState().phase, "ready");
    assert.equal(c.getState().busy, false);
    assert.equal(f.live.size, 2);

    const png = c.getReadyArtifact("png");
    const svg = c.getReadyArtifact("svg");

    assert.ok(png);
    assert.ok(svg);

    assert.equal(c.getReadyArtifact("vcf"), null);

    await assert.rejects(() => c.generate());

    c.invalidate();

    assert.equal(c.getState().phase, "invalidated");
    assert.equal(c.getReadyArtifact("png"), null);
    assert.equal(c.getReadyArtifact("svg"), null);
    assert.equal(f.live.size, 0);

    assert.deepEqual(
        [...f.revoked].sort(),
        [png.url, svg.url].sort()
    );
});

test("Changed disclosure invalidates an unconfirmed review", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "Alex Morgan",
        email: "alex@example.com"
    });

    const old = c.review("contact");

    f.select({ displayName: "Alex Morgan" });

    assert.throws(
        () => c.authorize(old, true),
        /acknowledgment required/
    );

    assert.equal(c.getState().phase, "invalidated");

    await assert.rejects(() => c.generate());

    assert.equal(f.live.size, 0);
});

test("Stale asynchronous generation cannot publish after replacement", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "First Contact"
    });

    authorize(f);
    f.pausePng();

    const first = c.generate();

    assert.equal(c.getState().busy, true);
    assert.equal(c.getState().phase, "generating");

    f.select({ displayName: "Second Contact" });

    authorize(f);

    await assert.rejects(
        () => c.generate(),
        /already pending/
    );

    f.finishPng();

    assert.equal(await first, false);
    assert.equal(f.live.size, 0);
    assert.equal(c.getState().phase, "authorized");
    assert.equal(c.getState().busy, false);

    assert.equal(await c.generate(), true);

    const png = c.getReadyArtifact("png");

    assert.ok(
        (await f.live.get(png.url).text())
            .includes("Second Contact")
    );
});

test("Oversized QR review retains independently authorized complete VCF", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "Alex Morgan",
        biography: "A".repeat(1000),
        links: Array.from(
            { length: 3 },
            (_, index) => ({
                label: "Website",
                url: `https://example.com/${index}/` +
                    "a".repeat(1000)
            })
        )
    });

    const qr = c.review("contact");

    assert.equal(qr.withinCapacity, false);
    assert.equal(qr.maximumBytes, 2331);

    assert.throws(
        () => c.authorize(qr, true),
        /capacity exceeded/
    );

    const vcf = authorize(f, "vcf");

    assert.equal(vcf.withinCapacity, true);
    assert.equal(vcf.maximumBytes, null);
    assert.equal(vcf.payload, qr.payload);

    assert.equal(await c.generate(), true);
    assert.equal(f.pngCalls(), 0);

    const result = c.getReadyArtifact("vcf");

    assert.equal(result.filename, "4o11o-contact.vcf");

    assert.deepEqual(
        Buffer.from(await f.live.get(result.url).arrayBuffer()),
        Buffer.from(qr.payload, "utf8")
    );
});

test("Partial object URL creation rolls back transactionally", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    authorize(f);
    f.failSecondUrl();

    await assert.rejects(
        () => c.generate(),
        /Synthetic URL creation failure/
    );

    assert.equal(c.getState().phase, "failed");
    assert.equal(c.getState().busy, false);

    assert.equal(f.live.size, 0);
    assert.equal(f.revoked.length, 1);

    assert.equal(c.getReadyArtifact("png"), null);
    assert.equal(c.getReadyArtifact("svg"), null);
});

test("Changed selected image exclusions invalidate authorization", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    f.selectImages({ organizationLogo: {} });

    const review = authorize(f);

    assert.ok(
        review.excluded.includes("Organization logo")
    );

    f.selectImages({});

    await assert.rejects(() => c.generate());

    assert.equal(c.getState().phase, "invalidated");
    assert.equal(f.live.size, 0);
});

test("Mode replacement and reset release all ready resources", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    authorize(f);

    assert.equal(await c.generate(), true);
    assert.equal(f.live.size, 2);

    const vcf = authorize(f, "vcf");

    assert.equal(f.live.size, 0);
    assert.equal(vcf.mode, "vcf");

    assert.equal(await c.generate(), true);
    assert.equal(f.live.size, 1);

    c.reset();

    assert.equal(c.getState().phase, "unavailable");
    assert.equal(c.getState().review, null);
    assert.equal(c.getState().formats.length, 0);
    assert.equal(f.live.size, 0);
    assert.equal(f.revoked.length, 3);

    assert.equal(c.getReadyArtifact("vcf"), null);
});
