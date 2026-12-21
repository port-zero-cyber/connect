import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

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
        selectedJson: "null",
        imageJson: "{}",
        attributionEnabled: true,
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
            },
            getPrivateImages() {
                throw new Error("Private image access prohibited");
            }
        };

        window.FollowThemeController = {
            getPreferences() {
                return JSON.parse(themeJson);
            }
        };

        window.FollowAttribution = {
            isEnabled() {
                return attributionEnabled;
            }
        };

        window.FollowContactEditor = {
            getValidatedContact() {
                throw new Error("Private contact access prohibited");
            }
        };
    `, context);

    load("html-card-serializer.js");

    return {
        select(contact) {
            context.selectedJson = JSON.stringify(contact);
        },
        images(images) {
            context.imageJson = JSON.stringify(images);
        },
        theme(cardTheme, cardAccent = "", builderTheme = "default") {
            context.themeJson = JSON.stringify({
                cardTheme,
                cardAccent,
                builderTheme,
                builderAccent: ""
            });
        },
        attribution(enabled) {
            context.attributionEnabled = enabled;
        },
        capture() {
            return runInContext(
                "window.FollowHTMLCardSerializer.captureSelectedContact()",
                context
            );
        },
        serialize() {
            return runInContext(
                "window.FollowHTMLCardSerializer.serializeSelectedContact()",
                context
            );
        }
    };
}

test("Standalone HTML requires a valid selected identity", () => {
    const f = fixture();

    assert.throws(() => f.serialize(), /sharing selection/);

    f.select({ email: "alex@example.com" });

    assert.throws(() => f.serialize(), /displayName/);

    f.select({
        displayName: "Alex Morgan",
        links: [{ label: "Unsafe", url: "java" + "script:alert(1)" }]
    });

    assert.throws(() => f.serialize(), /url/);
});

test("Standalone HTML preserves every selected canonical contact field", () => {
    const f = fixture();

    const contact = {
        displayName: "Alex Morgan",
        givenName: "Alex",
        familyName: "Morgan",
        organization: "Synthetic Organization",
        jobTitle: "Security Analyst",
        department: "Engineering",
        email: "alex@example.com",
        telephone: "+1 555 0100",
        streetAddress: "123 Example Street\nSuite 100",
        city: "Example City",
        region: "Example Region",
        postalCode: "12345",
        country: "Example Country",
        biography: "Synthetic biography",
        conference: "Example Conference"
    };

    f.select(contact);

    const html = f.serialize();

    for (const value of Object.values(contact)) {
        assert.ok(html.includes(value), value);
    }

    assert.match(html, /<!doctype html>/);
    assert.match(html, /<meta charset="utf-8">/);
    assert.match(html, /<h1>Alex Morgan<\/h1>/);
    assert.match(html, /readable, unencrypted information/);
    assert.match(html, /user-provided and unverified/);
    assert.ok(html.endsWith("</html>\n"));
    assert.ok(!html.startsWith("\uFEFF"));
});

test("Standalone HTML encodes untrusted text and website attributes", () => {
    const f = fixture();

    f.select({
        displayName: '<script>alert("synthetic")</script>',
        biography: '<img src=x onerror="alert(1)"> & test',
        links: [{
            label: 'Example "link" <unsafe>',
            url: "https://example.com/?a=1&b=2"
        }]
    });

    const html = f.serialize();

    assert.ok(html.includes(
        "&lt;script&gt;alert(&quot;synthetic&quot;)&lt;/script&gt;"
    ));

    assert.ok(html.includes(
        "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; test"
    ));

    assert.ok(html.includes("Example &quot;link&quot; &lt;unsafe&gt;"));

    assert.ok(html.includes(
        'href="https://example.com/?a=1&amp;b=2"'
    ));

    assert.ok(html.includes('tabindex="0"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
    assert.ok(html.includes('referrerpolicy="no-referrer"'));

    assert.doesNotMatch(html, /<script\b/i);
    assert.doesNotMatch(html, /<img src=x/i);
    assert.doesNotMatch(html, /<iframe\b/i);
    assert.doesNotMatch(html, /<link\b/i);

    assert.match(html, /script-src 'none'/);
    assert.match(html, /connect-src 'none'/);
    assert.match(html, /img-src data:/);
});

test("Standalone HTML includes only selected processed images", () => {
    const f = fixture();

    f.select({ displayName: "Alex Morgan" });

    assert.doesNotMatch(f.serialize(), /<img\b/);

    f.images({ profilePhoto: pixel });

    const html = f.serialize();

    assert.ok(html.includes(pixel.dataURL));
    assert.match(html, /alt="Profile photograph"/);
    assert.match(html, /width="1" height="1"/);

    assert.doesNotMatch(html, /alt="Organization logo"/);

    f.images({
        profilePhoto: pixel,
        organizationLogo: pixel
    });

    assert.equal(
        [...f.serialize().matchAll(/<img\b/g)].length,
        2
    );
});

test("Standalone HTML includes two independently selected organization logos", () => {
    const f = fixture();

    f.select({ displayName: "Synthetic Professional" });
    f.images({ organizationLogo2: pixel });

    let html = f.serialize();
    assert.match(html, /alt="Additional organization logo"/);
    assert.doesNotMatch(html, /alt="Organization logo"/);
    assert.equal([...html.matchAll(/<img\b/g)].length, 1);

    f.images({
        profilePhoto: pixel,
        organizationLogo: pixel,
        organizationLogo2: pixel
    });

    html = f.serialize();
    assert.equal([...html.matchAll(/<img\b/g)].length, 3);
    assert.ok(html.indexOf('alt="Profile photograph"') <
        html.indexOf('alt="Organization logo"'));
    assert.ok(html.indexOf('alt="Organization logo"') <
        html.indexOf('alt="Additional organization logo"'));
});

test("Standalone HTML rejects malformed processed image descriptors", () => {
    const f = fixture();

    f.select({ displayName: "Alex Morgan" });

    const invalid = [
        { ...pixel, mimeType: "image/svg+xml" },
        { ...pixel, width: 513 },
        { ...pixel, width: 0 },
        { ...pixel, width: 2 },
        { ...pixel, height: 1.5 },
        { ...pixel, dataURL: "https://example.com/image.png" },
        { ...pixel, dataURL: 'data:image/png;base64,AAAA" onerror="x' },
        { ...pixel, dataURL: "data:image/png;base64," + "A".repeat(64) },
        { ...pixel, dataURL: "data:image/png;base64," + "A".repeat(2097156) }
    ];

    for (const image of invalid) {
        f.images({ profilePhoto: image });

        assert.throws(() => f.serialize(), /PNG|image/);
    }

    f.images({ unexpected: pixel });

    assert.throws(() => f.serialize(), /Unsupported selected image/);
});

test("Standalone HTML preserves all four card themes and valid accents", () => {
    const f = fixture();

    f.select({ displayName: "Alex Morgan" });

    for (const [theme, background, accent] of [
        ["default", "#F8FAFC", "#4F46E5"],
        ["professional-light", "#F1F5F9", "#2563EB"],
        ["professional-dark", "#18181B", "#A78BFA"],
        ["monochrome", "#F5F5F5", "#262626"]
    ]) {
        f.theme(theme);

        const html = f.serialize();

        assert.ok(html.includes(`data-theme="${theme}"`));
        assert.ok(html.includes(`background: ${background};`));
        assert.ok(html.includes(`color: ${accent};`));
    }

    f.theme("default", "#005A32");

    assert.ok(f.serialize().includes("color: #005A32;"));

    f.theme("professional-dark", "#FFFFFF");

    assert.ok(f.serialize().includes("color: #FFFFFF;"));
});

test("Standalone HTML rejects unsupported themes and unsafe accents", () => {
    const f = fixture();

    f.select({ displayName: "Alex Morgan" });

    f.theme("unsupported");

    assert.throws(() => f.serialize(), /Unsupported card theme/);

    f.theme("default", "#FFFFFF");

    assert.throws(() => f.serialize(), /contrast/);

    f.theme("default", "red; background: url(example)");

    assert.throws(() => f.serialize(), /Invalid card accent/);
});

test("Standalone HTML captures immutable deterministic disclosure snapshots", () => {
    const f = fixture();

    f.select({
        displayName: "Zoë Morgan",
        biography: "Unicode résumé\n第二行"
    });

    f.images({ profilePhoto: pixel });

    f.theme("default", "#005A32");

    const first = f.capture();

    assert.ok(Object.isFrozen(first));
    assert.ok(Object.isFrozen(first.contact));
    assert.ok(Object.isFrozen(first.images));
    assert.ok(Object.isFrozen(first.images.profilePhoto));

    assert.equal(first.payload, f.serialize());
    assert.ok(first.payload.includes("Zoë Morgan"));
    assert.ok(first.payload.includes("Unicode résumé\n第二行"));

    f.theme("default", "#005A32", "professional-dark");

    assert.equal(first.payload, f.serialize());

    f.theme("monochrome");

    assert.notEqual(first.payload, f.serialize());

    f.theme("default", "#005A32");

    assert.equal(first.payload, f.serialize());

    f.select({ displayName: "Updated Contact" });

    assert.notEqual(first.payload, f.serialize());
    assert.ok(first.payload.includes("Zoë Morgan"));

    f.select({ displayName: "Zoë Morgan" });

    assert.doesNotMatch(f.serialize(), /Unicode résumé/);
});

test("HTML attribution is optional, linked, script-free and snapshot-bound", () => {
    const f = fixture();
    f.select({ displayName: "Example Professional" });

    const before = f.capture();
    assert.equal(before.attributionEnabled, true);
    assert.match(before.payload, /Created using <a href="https:\/\/port-zero-cyber.github.io\/connect\/create\/"/);
    assert.match(before.payload, /4o11o<\/a>\.<\/p>/);
    assert.doesNotMatch(before.payload, /<script\b/i);

    f.attribution(false);
    const after = f.capture();
    assert.equal(after.attributionEnabled, false);
    assert.doesNotMatch(after.payload, /class="attribution"/);
    assert.notEqual(before.payload, after.payload);
    assert.match(before.payload, /class="attribution"/);

    f.attribution(true);
    assert.equal(f.capture().payload, before.payload);
    f.attribution("false");
    assert.throws(() => f.capture(), /attribution/);
});
