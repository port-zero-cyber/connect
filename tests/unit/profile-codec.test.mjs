import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { TextEncoder, TextDecoder } from "node:util";

const pixel = {
    mimeType: "image/png",
    width: 1,
    height: 1,
    dataURL: "data:image/png;base64," +
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jK1sAAAAASUVORK5CYII="
};

function fixture() {
    const context = createContext({
        window: {
            atob(value) {
                return Buffer.from(value, "base64").toString("latin1");
            }
        },
        URL,
        TextEncoder,
        TextDecoder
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
    load("profile-codec.js");

    function execute(expression, value) {
        context.input = JSON.stringify(value);

        return runInContext(expression, context);
    }

    return {
        blank() {
            return JSON.parse(runInContext(
                `JSON.stringify({
                    format: "4o11o-profile",
                    version: 1,
                    contact: window.FollowContactModel.normalizeContact(),
                    sharing: { fields: [], links: [], images: [] },
                    images: {},
                    themes: {
                        builderTheme: "default",
                        builderAccent: "",
                        cardTheme: "default",
                        cardAccent: ""
                    }
                })`,
                context
            ));
        },

        normalize(value) {
            return execute(
                "window.FollowProfileCodec.normalizeProfile(JSON.parse(input))",
                value
            );
        },

        serialize(value) {
            return execute(
                "window.FollowProfileCodec.serializeProfile(JSON.parse(input))",
                value
            );
        },

        parse(value) {
            context.bytes = typeof value === "string"
                ? Buffer.from(value, "utf8")
                : value;

            return runInContext(
                "window.FollowProfileCodec.parseProfile(Uint8Array.from(bytes))",
                context
            );
        }
    };
}

test("Versioned profiles preserve valid unfinished drafts", () => {
    const f = fixture();
    const profile = f.normalize(f.blank());

    assert.equal(profile.format, "4o11o-profile");
    assert.equal(profile.version, 1);
    assert.equal(profile.contact.displayName, "");
    assert.equal(Object.keys(profile.contact).length, 16);

    assert.ok(Object.isFrozen(profile));
    assert.ok(Object.isFrozen(profile.contact));
    assert.ok(Object.isFrozen(profile.sharing));
    assert.ok(Object.isFrozen(profile.themes));
});

test("Complete private profiles round-trip deterministically", () => {
    const f = fixture();
    const p = f.blank();

    p.contact.displayName = "Zoë Morgan";
    p.contact.biography = "Private résumé\n第二行";
    p.contact.email = "alex@example.com";

    p.contact.links.push({
        label: "Private website",
        url: "https://example.com/"
    });

    p.images.profilePhoto = pixel;

    p.sharing.fields = ["displayName"];
    p.themes.cardTheme = "professional-dark";
    p.themes.cardAccent = "#FFFFFF";

    const text = f.serialize(p);
    const restored = f.parse(text);

    assert.equal(restored.contact.biography, p.contact.biography);
    assert.equal(restored.contact.email, p.contact.email);
    assert.equal(restored.contact.links[0].label, "Private website");
    assert.equal(restored.images.profilePhoto.dataURL, pixel.dataURL);
    assert.deepEqual([...restored.sharing.fields], ["displayName"]);

    assert.equal(f.serialize(restored), text);
    assert.ok(text.endsWith("\n"));
    assert.ok(!text.startsWith("\uFEFF"));
});

test("Unknown versions, missing keys and prohibited properties fail closed", () => {
    const f = fixture();

    for (const change of [
        p => { p.version = 2; },
        p => { p.version = "1"; },
        p => { p.format = "other-format"; },
        p => { delete p.contact; },
        p => { delete p.contact.email; },
        p => { p.artifacts = []; },
        p => { p.sharing.authorization = true; },
        p => { p.contact.constructor = {}; },
        p => { p.themes.extra = "value"; }
    ]) {
        const p = f.blank();

        change(p);

        assert.throws(() => f.normalize(p));
    }

    assert.throws(
        () => f.parse('{"__proto__":{"polluted":true}}'),
        /Unexpected profile property/
    );

    assert.equal(Object.prototype.polluted, undefined);
});

test("Profile contacts retain canonical validation boundaries", () => {
    const f = fixture();

    for (const change of [
        p => { p.contact.email = "invalid-email"; },
        p => { p.contact.displayName = "A".repeat(121); },
        p => { p.contact.biography = "\u0000"; },
        p => { p.contact.links = [{
            label: "Unsafe",
            url: "java" + "script:alert(1)"
        }]; },
        p => { p.contact.links = [{
            label: "Invalid",
            url: "https://example.com/",
            extra: true
        }]; }
    ]) {
        const p = f.blank();

        change(p);

        assert.throws(() => f.normalize(p));
    }
});

test("Field sharing selections are canonical and duplicate-free", () => {
    const f = fixture();
    const p = f.blank();

    p.sharing.fields = ["email", "displayName", "biography"];

    assert.deepEqual(
        [...f.normalize(p).sharing.fields],
        ["displayName", "email", "biography"]
    );

    p.sharing.fields = ["email", "email"];

    assert.throws(() => f.normalize(p), /sharing selection/);

    p.sharing.fields = ["unknown"];

    assert.throws(() => f.normalize(p), /sharing selection/);
});

test("Link selections are bounded to existing ordered links", () => {
    const f = fixture();
    const p = f.blank();

    p.contact.links = [
        { label: "First", url: "https://example.com/" },
        { label: "Second", url: "https://example.org/" }
    ];

    p.sharing.links = [1, 0];

    assert.deepEqual(
        [...f.normalize(p).sharing.links],
        [0, 1]
    );

    for (const invalid of [[2], [-1], ["0"], [0, 0]]) {
        p.sharing.links = invalid;

        assert.throws(() => f.normalize(p));
    }

    p.contact.links = Array.from(
        { length: 11 },
        () => ({
            label: "Example",
            url: "https://example.com/"
        })
    );

    p.sharing.links = [];

    assert.throws(() => f.normalize(p), /collection/);
});

test("Private images and independent image disclosure are preserved", () => {
    const f = fixture();
    const p = f.blank();

    p.images.organizationLogo = pixel;
    p.images.profilePhoto = pixel;
    p.sharing.images = ["organizationLogo"];

    const profile = f.normalize(p);

    assert.deepEqual(
        Object.keys(profile.images),
        ["profilePhoto", "organizationLogo"]
    );

    assert.deepEqual(
        [...profile.sharing.images],
        ["organizationLogo"]
    );

    assert.ok(Object.isFrozen(profile.images.profilePhoto));

    delete p.images.organizationLogo;

    assert.throws(() => f.normalize(p));
});

test("Three optional images remain independently selected in version 1 backups", () => {
    const f = fixture();
    const profile = f.blank();

    profile.images.profilePhoto = pixel;
    profile.images.organizationLogo = pixel;
    profile.images.organizationLogo2 = pixel;
    profile.sharing.images = ["organizationLogo2", "profilePhoto"];

    const normalized = f.normalize(profile);

    assert.deepEqual(Object.keys(normalized.images), [
        "profilePhoto", "organizationLogo", "organizationLogo2"
    ]);
    assert.deepEqual([...normalized.sharing.images], [
        "profilePhoto", "organizationLogo2"
    ]);

    const json = f.serialize(profile);
    const restored = f.parse(json);

    assert.equal(restored.version, 1);
    assert.equal(restored.images.organizationLogo2.dataURL, pixel.dataURL);
    assert.equal(f.serialize(restored), json);

    delete profile.images.organizationLogo2;
    assert.throws(() => f.normalize(profile), /sharing selection/);
});

test("Legacy two-image backups remain valid and unknown image keys fail closed", () => {
    const f = fixture();
    const legacy = f.blank();

    legacy.images.profilePhoto = pixel;
    legacy.images.organizationLogo = pixel;
    legacy.sharing.images = ["organizationLogo"];

    assert.equal(
        f.parse(f.serialize(legacy)).images.organizationLogo2,
        undefined
    );

    const invalid = f.blank();
    invalid.images.organizationLogo3 = pixel;

    assert.throws(() => f.normalize(invalid), /profile property/);
});

test("Malformed and oversized image descriptors are rejected", () => {
    const f = fixture();

    for (const image of [
        { ...pixel, mimeType: "image/svg+xml" },
        { ...pixel, width: 513 },
        { ...pixel, width: 2 },
        { ...pixel, height: 0 },
        { ...pixel, dataURL: "https://example.com/image.png" },
        { ...pixel, dataURL: "data:image/png;base64," + "A".repeat(64) },
        { ...pixel, dataURL: "data:image/png;base64," + "A".repeat(2097156) },
        { ...pixel, extra: true }
    ]) {
        const p = f.blank();

        p.images.profilePhoto = image;

        assert.throws(() => f.normalize(p));
    }
});

test("Independent themes and safe accents are preserved", () => {
    const f = fixture();
    const p = f.blank();

    for (const theme of [
        "default",
        "professional-light",
        "professional-dark",
        "monochrome"
    ]) {
        p.themes.builderTheme = theme;
        p.themes.builderAccent = "";

        assert.equal(
            f.normalize(p).themes.builderTheme,
            theme
        );
    }

    p.themes.builderTheme = "professional-dark";
    p.themes.builderAccent = "#ffffff";
    p.themes.cardTheme = "default";
    p.themes.cardAccent = "#005a32";

    const themes = f.normalize(p).themes;

    assert.equal(themes.builderAccent, "#FFFFFF");
    assert.equal(themes.cardAccent, "#005A32");

    for (const invalid of [
        "#FFFFFF",
        "red",
        "red; background: url(example)"
    ]) {
        p.themes.cardAccent = invalid;

        assert.throws(() => f.normalize(p), /accent/);
    }

    p.themes.cardTheme = "unsupported";

    assert.throws(() => f.normalize(p), /theme/);
});

test("Duplicate JSON properties including escaped equivalents are rejected", () => {
    const f = fixture();

    for (const text of [
        '{"version":1,"version":2}',
        '{"version":1,"\\u0076ersion":1}',
        '{"contact":{"email":"a","email":"b"}}',
        '{"images":{"profilePhoto":{},"profilePhoto":{}}}'
    ]) {
        assert.throws(() => f.parse(text), /Duplicate JSON property/);
    }

    const p = f.blank();

    p.contact.biography = 'Text with {"key":"value","key":"value"}';

    assert.equal(
        f.parse(f.serialize(p)).contact.biography,
        p.contact.biography
    );
});

test("Invalid UTF-8, malformed JSON and oversized files are rejected", () => {
    const f = fixture();

    assert.throws(() => f.parse(Buffer.alloc(0)), /file size/);

    assert.throws(
        () => f.parse(Buffer.alloc(5 * 1024 * 1024 + 1)),
        /file size/
    );

    assert.throws(() => f.parse(Buffer.from([255, 254])));
    assert.throws(() => f.parse("\uFEFF{}"), /BOM/);

    for (const value of [
        "{", '{"contact":}', '{"a":1,}',
        '{"a":01}', '{"a":"\\q"}', "{} {}"
    ]) {
        assert.throws(() => f.parse(value));
    }
});

test("Excessive JSON nesting and collection sizes fail before normalization", () => {
    const f = fixture();

    assert.throws(
        () => f.parse("[".repeat(9) + "0" + "]".repeat(9)),
        /nesting limit/
    );

    assert.throws(
        () => f.parse(JSON.stringify(Array(17).fill(0))),
        /array limit/
    );

    const largeObject = Object.fromEntries(
        Array.from({ length: 33 }, (_, index) =>
            [`key${index}`, index]
        )
    );

    assert.throws(
        () => f.parse(JSON.stringify(largeObject)),
        /object limit/
    );
});

test("Version-one attribution defaults on and opt-out round-trips safely", () => {
    const f = fixture();
    const legacy = f.blank();
    const previous = f.normalize(legacy);
    assert.equal(previous.attribution.enabled, true);
    assert.equal(f.parse(f.serialize(legacy)).attribution.enabled, true);

    const current = f.blank();
    current.attribution = { enabled: false };
    const encoded = f.serialize(current);
    assert.equal(f.parse(encoded).attribution.enabled, false);
    assert.equal(f.serialize(f.parse(encoded)), encoded);

    for (const bad of ["false", null, 0]) {
        const invalid = f.blank();
        invalid.attribution = { enabled: bad };
        assert.throws(() => f.serialize(invalid), /attribution/);
    }
    const invalidExtra = f.blank();
    invalidExtra.attribution = { enabled: true, extra: "unexpected" };
    assert.throws(() => f.serialize(invalidExtra), /profile property/);
});
