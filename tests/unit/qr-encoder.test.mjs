import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { TextEncoder } from "node:util";
import jsQR from "jsqr";

function loadSource(path) {
    return readFileSync(
        new URL(`../../${path}`, import.meta.url),
        "utf8"
    );
}

const context = createContext({
    window: {},
    URL,
    TextEncoder
});

runInContext(
    loadSource("assets/js/contact-model.js"),
    context
);

runInContext(`
    window.FollowDisclosure = {
        getSelectedContact() {
            return JSON.parse(selectedJson);
        }
    };

    window.FollowContactEditor = {
        getValidatedContact() {
            throw new Error("Private draft access prohibited");
        }
    };
`, context);

runInContext(
    loadSource("assets/js/vcard-serializer.js"),
    context
);

runInContext(
    loadSource("assets/vendor/qrcodegen-v1.8.0-es6.js"),
    context
);

runInContext(
    "window.qrcodegen = qrcodegen;",
    context
);

runInContext(
    loadSource("assets/js/qr-encoder.js"),
    context
);

function select(contact) {
    context.selectedJson = JSON.stringify(contact);
}

function serialize() {
    return runInContext(
        "window.FollowVCardSerializer.serializeSelectedContact()",
        context
    );
}

function contactQr() {
    return runInContext(
        "window.FollowQrEncoder.encodeContact()",
        context
    );
}

function websiteQr(index) {
    context.linkIndex = index;

    return runInContext(
        "window.FollowQrEncoder.encodeWebsite(linkIndex)",
        context
    );
}

// Independent test-only rasterization.
// Production PNG and SVG rendering remain separate.

function decode(result) {
    const scale = 5;

    assert.equal(result.quietZone, 4);
    assert.equal(result.matrix.length, result.size);
    assert.equal(result.size, result.version * 4 + 17);

    const width = (result.size + 8) * scale;

    const pixels = new Uint8ClampedArray(
        width * width * 4
    );

    pixels.fill(255);

    for (let y = 0; y < result.size; y++) {
        assert.equal(
            result.matrix[y].length,
            result.size
        );

        for (let x = 0; x < result.size; x++) {
            const module = result.matrix[y][x];

            assert.equal(typeof module, "boolean");

            if (!module) {
                continue;
            }

            for (let dy = 0; dy < scale; dy++) {
                for (let dx = 0; dx < scale; dx++) {
                    const py = (y + 4) * scale + dy;
                    const px = (x + 4) * scale + dx;
                    const offset = (py * width + px) * 4;

                    pixels[offset] = 0;
                    pixels[offset + 1] = 0;
                    pixels[offset + 2] = 0;
                }
            }
        }
    }

    const decoded = jsQR(
        pixels,
        width,
        width,
        { inversionAttempts: "dontInvert" }
    );

    assert.ok(decoded, "Independent decoding failed");

    return decoded;
}

function assertExactBytes(result, expected) {
    const decoded = decode(result);

    assert.deepEqual(
        Buffer.from(decoded.binaryData),
        Buffer.from(expected, "utf8")
    );

    assert.equal(decoded.data, expected);

    return decoded;
}

// Produce valid contact selections whose serialized UTF-8
// payloads reach an exact capacity boundary, including
// vCard folding overhead.

function boundarySelection(target, unicode) {
    for (let nameLength = 1; nameLength <= 8; nameLength++) {
        const contact = {
            displayName: "A".repeat(nameLength),
            biography: unicode
                ? "\u00E9" + "A".repeat(999)
                : "A".repeat(1000),
            links: [{
                label: "Website",
                url: "https://example.com/"
            }]
        };

        select(contact);

        const baseLength = Buffer.byteLength(
            serialize(),
            "utf8"
        );

        const estimate = Math.floor(
            (target - baseLength) * 74 / 77
        );

        for (
            let length = Math.max(0, estimate - 12);
            length <= estimate + 12;
            length++
        ) {
            contact.links[0].url =
                "https://example.com/" + "a".repeat(length);

            select(contact);

            if (
                Buffer.byteLength(serialize(), "utf8")
                === target
            ) {
                return contact;
            }
        }
    }

    assert.fail("Exact capacity fixture unavailable");
}

function assertCapacityBoundary(maximum, unicode) {
    select(boundarySelection(maximum, unicode));

    const result = contactQr();

    assert.equal(result.byteLength, maximum);
    assert.equal(result.maximumBytes, maximum);
    assert.equal(result.version, 40);
    assert.equal(result.errorCorrection, "M");
    assert.equal(result.usesEci, unicode);

    select(boundarySelection(maximum + 1, unicode));

    const oversizedPayload = serialize();

    assert.throws(
        () => contactQr(),
        error =>
            error.code === "QR_CAPACITY_EXCEEDED" &&
            error.byteLength === maximum + 1 &&
            error.maximumBytes === maximum
    );

    assert.equal(serialize(), oversizedPayload);
}

test("ASCII contact QR decodes to exact serialized bytes", () => {
    select({
        displayName: "Alex Morgan",
        organization: "Example Company",
        email: "alex@example.com"
    });

    const expected = serialize();
    const result = contactQr();

    assert.equal(result.mode, "contact");
    assert.equal(result.payload, expected);
    assert.equal(result.usesEci, false);
    assert.equal(result.byteLength, Buffer.byteLength(expected));

    assertExactBytes(result, expected);
});

test("Unicode contact QR preserves UTF-8 bytes and ECI", () => {
    select({
        displayName: "Jos\u00E9 \u6771",
        biography: "Example \u{1F600}"
    });

    const expected = serialize();
    const result = contactQr();

    assert.equal(result.usesEci, true);
    assert.equal(result.maximumBytes, 2330);

    const decoded = assertExactBytes(result, expected);

    assert.ok(
        decoded.chunks.some(chunk =>
            chunk.type === "eci" &&
            chunk.assignmentNumber === 26
        )
    );
});

test("Website QR contains only the selected canonical URL", () => {
    select({
        displayName: "Alex Morgan",
        email: "alex@example.com",
        links: [
            {
                label: "First website",
                url: "https://example.com/"
            },
            {
                label: "Second website",
                url: "https://EXAMPLE.ORG/a;b,c?x=1&y=2"
            }
        ]
    });

    const result = websiteQr(1);

    const expected =
        "https://example.org/a;b,c?x=1&y=2";

    assert.equal(result.mode, "website");
    assert.equal(result.payload, expected);
    assert.equal(result.usesEci, false);

    assertExactBytes(result, expected);
});

test("Invalid sharing selections and website indexes fail closed", () => {
    select(null);

    assert.throws(() => contactQr());
    assert.throws(() => websiteQr(0));

    select({ displayName: "Alex Morgan" });

    assert.throws(() => websiteQr(0));

    select({
        displayName: "Alex Morgan",
        links: [{
            label: "Website",
            url: "https://example.com/"
        }]
    });

    for (const index of [-1, 1, 0.5, "0", null]) {
        assert.throws(() => websiteQr(index));
    }

    select({
        displayName: "Alex Morgan",
        links: [{
            label: "Invalid website",
            url: "data:text/html,example"
        }]
    });

    assert.throws(() => websiteQr(0));
});

test("Equivalent payloads produce immutable deterministic matrices", () => {
    select({
        displayName: "Alex Morgan",
        telephone: "+1-202-555-0100"
    });

    const first = contactQr();
    const second = contactQr();

    assert.deepEqual(first, second);

    assert.ok(Object.isFrozen(first));
    assert.ok(Object.isFrozen(first.matrix));

    assert.ok(
        first.matrix.every(row => Object.isFrozen(row))
    );

    assert.ok(
        ["M", "Q", "H"].includes(first.errorCorrection)
    );

    assert.equal(first.quietZone, 4);
});

test("ASCII capacity boundary rejects overflow without truncation", () => {
    assertCapacityBoundary(2331, false);
});

test("Unicode ECI capacity boundary rejects overflow without truncation", () => {
    assertCapacityBoundary(2330, true);
});

test("QR encoding uses the current disclosure projection", () => {
    select({
        displayName: "Alex Morgan",
        email: "alex@example.com"
    });

    const first = contactQr();

    select({
        displayName: "Alex Morgan"
    });

    const second = contactQr();

    assert.notEqual(first.payload, second.payload);
    assert.ok(first.payload.includes("alex@example.com"));
    assert.ok(!second.payload.includes("alex@example.com"));

    assertExactBytes(second, serialize());

    select(null);

    assert.throws(() => contactQr());
});
