import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { TextEncoder } from "node:util";
import { Blob } from "node:buffer";

const red = {
    mimeType: "image/png",
    width: 1,
    height: 1,
    dataURL: "data:image/png;base64," +
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC"
};

const blue = {
    ...red,
    dataURL: "data:image/png;base64," +
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC"
};

function fixture() {
    const live = new Map();
    const revoked = [];

    let next = 0;

    class FixtureURL extends URL {
        static createObjectURL(blob) {
            const url = `blob:synthetic-${++next}`;

            live.set(url, blob);

            return url;
        }

        static revokeObjectURL(url) {
            revoked.push(url);
            live.delete(url);
        }
    }

    const context = createContext({
        window: {
            atob(value) {
                return Buffer.from(value, "base64").toString("latin1");
            }
        },
        URL: FixtureURL,
        Blob,
        TextEncoder,
        selectedJson: "null",
        imageJson: "{}",
        themeJson: JSON.stringify({
            cardTheme: "default",
            cardAccent: "",
            builderTheme: "default",
            builderAccent: ""
        })
    });

    function load(name) {
        runInContext(
            readFileSync(
                new URL(`../../assets/js/${name}`, import.meta.url),
                "utf8"
            ),
            context
        );
    }

    load("contact-model.js");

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

        window.FollowThemeController = {
            getPreferences() {
                return JSON.parse(themeJson);
            }
        };

        window.FollowContactEditor = {
            getValidatedContact() {
                throw new Error("Private draft access prohibited");
            }
        };
    `, context);

    load("vcard-serializer.js");
    load("html-card-serializer.js");
    load("artifact-generator.js");
    load("artifact-controller.js");

    return {
        controller: context.window.FollowArtifactController,
        live,
        revoked,

        select(contact) {
            context.selectedJson = JSON.stringify(contact);
        },

        images(selection) {
            context.imageJson = JSON.stringify(selection);
        },

        theme(cardTheme, cardAccent = "", builderTheme = "default") {
            context.themeJson = JSON.stringify({
                cardTheme,
                cardAccent,
                builderTheme,
                builderAccent: ""
            });
        }
    };
}

function authorize(f, mode = "html") {
    const review = f.controller.review(mode);

    f.controller.authorize(review, true);

    return review;
}

test("HTML generation requires exact review and explicit authorization", async () => {
    const f = fixture();
    const c = f.controller;

    assert.throws(() => c.review("html"), /sharing selection/);

    f.select({ displayName: "Alex Morgan" });

    await assert.rejects(
        () => c.generate(),
        /authorization required/
    );

    const review = c.review("html");

    assert.equal(review.mode, "html");
    assert.equal(review.maximumBytes, null);
    assert.equal(review.withinCapacity, true);

    assert.throws(
        () => c.authorize({ ...review }, true),
        /acknowledgment required/
    );

    assert.throws(
        () => c.authorize(review, false),
        /acknowledgment required/
    );

    assert.equal(f.live.size, 0);
    assert.equal(c.getReadyArtifact("html"), null);
});

test("Authorized HTML publishes exactly reviewed UTF-8 bytes", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({
        displayName: "Zoë Morgan",
        biography: "Résumé\n第二行",
        links: [{
            label: "Professional website",
            url: "https://example.com/"
        }]
    });

    f.images({ profilePhoto: red });
    f.theme("default", "#005A32");

    const review = authorize(f);

    assert.equal(review.byteLength, Buffer.byteLength(review.payload));
    assert.ok(review.included.some(item =>
        item.label === "Profile photograph"
    ));
    assert.ok(review.included.some(item =>
        item.value === "Professional website"
    ));
    assert.ok(review.included.some(item =>
        item.value === "#005A32"
    ));

    assert.deepEqual(
        [...review.excluded],
        ["Application presentation theme"]
    );

    assert.equal(await c.generate(), true);

    const artifact = c.getReadyArtifact("html");

    assert.equal(artifact.filename, "4o11o-contact.html");
    assert.equal(artifact.type, "text/html;charset=utf-8");

    const actual = Buffer.from(
        await f.live.get(artifact.url).arrayBuffer()
    );

    assert.deepEqual(actual, Buffer.from(review.payload, "utf8"));

    assert.deepEqual([...c.getState().formats], ["html"]);
    assert.equal(c.getReadyArtifact("png"), null);
    assert.equal(c.getReadyArtifact("vcf"), null);
    assert.equal(f.live.size, 1);
});

test("HTML appearance changes invalidate only relevant authorization", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });
    f.theme("default", "#005A32");

    authorize(f);

    await c.generate();

    const first = c.getReadyArtifact("html");

    f.theme("default", "#005A32", "professional-dark");

    assert.equal(c.getReadyArtifact("html"), first);
    assert.equal(f.live.size, 1);

    f.theme("default", "#262626");

    assert.equal(c.getReadyArtifact("html"), null);
    assert.equal(c.getState().phase, "invalidated");
    assert.equal(f.live.size, 0);
    assert.ok(f.revoked.includes(first.url));

    authorize(f);

    await c.generate();

    f.theme("monochrome");

    assert.equal(c.getReadyArtifact("html"), null);
    assert.equal(f.live.size, 0);
});

test("Changed selected image bytes revoke HTML even in the same slot", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });
    f.images({ profilePhoto: red });

    const review = authorize(f);

    await c.generate();

    const first = c.getReadyArtifact("html");

    f.images({ profilePhoto: blue });

    assert.equal(c.getReadyArtifact("html"), null);
    assert.equal(f.live.size, 0);
    assert.ok(f.revoked.includes(first.url));

    assert.throws(
        () => c.authorize(review, true),
        /acknowledgment required/
    );

    const updated = authorize(f);

    assert.ok(updated.payload.includes(blue.dataURL));
    assert.ok(!updated.payload.includes(red.dataURL));

    await c.generate();

    f.images({});

    assert.equal(c.getReadyArtifact("html"), null);
    assert.equal(f.live.size, 0);
});

test("Pending HTML byte verification rejects a stale generation", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    authorize(f);

    const pending = c.generate();

    f.select({ displayName: "Updated Contact" });

    assert.equal(await pending, false);
    assert.equal(c.getReadyArtifact("html"), null);
    assert.equal(f.live.size, 0);
    assert.equal(c.getState().busy, false);

    authorize(f);

    assert.equal(await c.generate(), true);
    assert.equal(f.live.size, 1);

    c.reset();

    assert.equal(f.live.size, 0);
});

test("HTML and VCF mode replacement releases resources and preserves isolation", async () => {
    const f = fixture();
    const c = f.controller;

    f.select({ displayName: "Alex Morgan" });

    authorize(f);

    await c.generate();

    const html = c.getReadyArtifact("html");

    authorize(f, "vcf");

    assert.equal(c.getReadyArtifact("html"), null);
    assert.ok(f.revoked.includes(html.url));
    assert.equal(f.live.size, 0);

    await c.generate();

    const vcf = c.getReadyArtifact("vcf");

    f.theme("professional-dark");

    assert.equal(c.getReadyArtifact("vcf"), vcf);

    authorize(f);

    assert.equal(c.getReadyArtifact("vcf"), null);
    assert.ok(f.revoked.includes(vcf.url));

    await c.generate();

    c.reset();

    assert.equal(f.live.size, 0);
    assert.equal(c.getState().phase, "unavailable");
    assert.deepEqual([...c.getState().formats], []);
});
