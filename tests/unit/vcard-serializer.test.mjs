import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { TextEncoder } from "node:util";

function readSource(name) {
    return readFileSync(
        new URL(`../../assets/js/${name}`, import.meta.url),
        "utf8"
    );
}

const context = createContext({
    window: {},
    URL,
    TextEncoder
});

runInContext(readSource("contact-model.js"), context);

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

runInContext(readSource("vcard-serializer.js"), context);

function serialize(selection) {
    context.selectedJson = JSON.stringify(selection);

    return runInContext(
        "window.FollowVCardSerializer.serializeSelectedContact()",
        context
    );
}

// Independent test-only content-line parser.

function parse(payload) {
    assert.ok(payload.endsWith("\r\n"));
    assert.ok(!payload.startsWith("\uFEFF"));
    assert.doesNotMatch(
        payload.replace(/\r\n/g, ""),
        /[\r\n]/
    );

    const physical = payload.slice(0, -2).split("\r\n");
    const logical = [];

    for (const line of physical) {
        assert.ok(Buffer.byteLength(line, "utf8") <= 75);
        assert.ok(line.isWellFormed());

        if (line.startsWith(" ")) {
            assert.ok(logical.length > 0);
            logical[logical.length - 1] += line.slice(1);
        } else {
            logical.push(line);
        }
    }

    assert.equal(logical.shift(), "BEGIN:VCARD");
    assert.equal(logical.shift(), "VERSION:3.0");
    assert.equal(logical.pop(), "END:VCARD");

    const properties = new Map();

    const allowed = new Set([
        "FN", "N", "ORG", "TITLE",
        "EMAIL", "TEL", "ADR", "URL", "NOTE"
    ]);

    for (const line of logical) {
        const separator = line.indexOf(":");

        assert.ok(separator > 0);

        const name = line.slice(0, separator);
        const value = line.slice(separator + 1);

        assert.ok(allowed.has(name), name);

        if (!properties.has(name)) {
            properties.set(name, []);
        }

        properties.get(name).push(value);
    }

    assert.equal(properties.get("FN")?.length, 1);
    assert.equal(properties.get("N")?.length, 1);

    for (const [name, values] of properties) {
        if (name !== "URL") {
            assert.equal(values.length, 1, name);
        }
    }

    return properties;
}

function components(value) {
    const result = [""];
    let escaped = false;

    for (const character of value) {
        if (escaped) {
            assert.ok("\\,;nN".includes(character));

            result[result.length - 1] +=
                character === "n" || character === "N"
                    ? "\n"
                    : character;

            escaped = false;
        } else if (character === "\\") {
            escaped = true;
        } else if (character === ";") {
            result.push("");
        } else {
            result[result.length - 1] += character;
        }
    }

    assert.equal(escaped, false);

    return result;
}

test("Minimal disclosed identity produces mandatory vCard properties", () => {
    const payload = serialize({
        displayName: "Alex Morgan"
    });

    const parsed = parse(payload);

    assert.deepEqual([...parsed.keys()], ["FN", "N"]);
    assert.equal(parsed.get("FN")[0], "Alex Morgan");

    assert.deepEqual(
        components(parsed.get("N")[0]),
        ["", "", "", "", ""]
    );
});

test("All selected canonical text fields are represented", () => {
    const parsed = parse(serialize({
        displayName: "Alex Morgan",
        givenName: "Alex",
        familyName: "Morgan",
        organization: "Example Company",
        department: "Security",
        jobTitle: "Analyst",
        email: "alex@example.com",
        telephone: "+1-202-555-0100",
        streetAddress: "100 Example Street",
        city: "Example City",
        region: "SC",
        postalCode: "29000",
        country: "USA",
        biography: "Security professional",
        conference: "Example Summit",
        links: [{
            label: "Website",
            url: "https://example.com/"
        }]
    }));

    assert.deepEqual(
        components(parsed.get("N")[0]),
        ["Morgan", "Alex", "", "", ""]
    );

    assert.deepEqual(
        components(parsed.get("ORG")[0]),
        ["Example Company", "Security"]
    );

    assert.deepEqual(
        components(parsed.get("ADR")[0]),
        ["", "", "100 Example Street", "Example City",
            "SC", "29000", "USA"]
    );

    assert.equal(parsed.get("TITLE")[0], "Analyst");
    assert.equal(parsed.get("EMAIL")[0], "alex@example.com");
    assert.equal(parsed.get("TEL")[0], "+1-202-555-0100");

    assert.deepEqual(
        components(parsed.get("NOTE")[0]),
        ["Security professional\nConference: Example Summit"]
    );

    assert.deepEqual(parsed.get("URL"), [
        "https://example.com/"
    ]);
});

test("Structured text escaping prevents property injection", () => {
    const input = {
        displayName: "Morgan, Alex",
        familyName: "Morgan;Example",
        organization: "Example\\Organization",
        biography: "First line\r\nTEL:9999999999\r\nEND:VCARD",
        streetAddress: "Building A; Room 2,\nExample Street"
    };

    const parsed = parse(serialize(input));

    assert.equal(parsed.has("TEL"), false);

    assert.deepEqual(
        components(parsed.get("FN")[0]),
        [input.displayName]
    );

    assert.equal(
        components(parsed.get("N")[0])[0],
        input.familyName
    );

    assert.equal(
        components(parsed.get("ORG")[0])[0],
        input.organization
    );

    assert.equal(
        components(parsed.get("NOTE")[0])[0],
        "First line\nTEL:9999999999\nEND:VCARD"
    );

    assert.equal(
        components(parsed.get("ADR")[0])[2],
        input.streetAddress
    );
});

test("UTF-8 folding preserves complete Unicode characters", () => {
    const displayName = "A".repeat(70) + "\u{1F600}";
    const biography = "\u00E9\u6771\u{1F600}".repeat(100);

    const payload = serialize({
        displayName,
        biography
    });

    assert.ok(payload.includes("\r\n "));

    const parsed = parse(payload);

    assert.equal(parsed.get("FN")[0], displayName);

    assert.equal(
        components(parsed.get("NOTE")[0])[0],
        biography
    );
});

test("Website URIs retain canonical punctuation and order", () => {
    const urls = [
        "https://example.com/a;b,c?x=1&y=2",
        "https://example.org/path?q=%C3%A9"
    ];

    const parsed = parse(serialize({
        displayName: "Alex Morgan",
        links: urls.map(url => ({
            label: "Website",
            url
        }))
    }));

    assert.deepEqual(parsed.get("URL"), urls);
});

test("Missing or invalid sharing selections fail closed", () => {
    for (const selection of [
        null,
        {},
        { displayName: "Alex\nMorgan" },
        { displayName: "A".repeat(121) },
        { displayName: "\uD800" },
        { displayName: "Alex Morgan", email: "invalid" },
        { displayName: "Alex Morgan", unexpected: true },
        {
            displayName: "Alex Morgan",
            links: [{
                label: "Invalid",
                url: "data:text/html,example"
            }]
        }
    ]) {
        assert.throws(() => serialize(selection));
    }
});

test("Serialization is deterministic and disclosure restricted", () => {
    const selection = {
        displayName: "Alex Morgan",
        department: "Security",
        city: "Example City"
    };

    const first = serialize(selection);
    const second = serialize(selection);

    assert.equal(first, second);

    const parsed = parse(first);

    assert.deepEqual([...parsed.keys()], [
        "FN", "N", "ORG", "ADR"
    ]);

    assert.deepEqual(
        components(parsed.get("ORG")[0]),
        ["", "Security"]
    );

    assert.equal(
        components(parsed.get("ADR")[0])[2],
        ""
    );

    assert.equal(parsed.has("EMAIL"), false);
    assert.equal(parsed.has("TEL"), false);
});

test("Valid oversized QR candidates retain complete VCF content", () => {
    const biography = "A".repeat(1000);

    const urls = Array.from(
        { length: 10 },
        (_, index) =>
            `https://example.com/${index}/` + "a".repeat(1900)
    );

    const payload = serialize({
        displayName: "Alex Morgan",
        biography,
        links: urls.map(url => ({
            label: "Website",
            url
        }))
    });

    assert.ok(Buffer.byteLength(payload, "utf8") > 2953);

    const parsed = parse(payload);

    assert.equal(parsed.get("NOTE")[0], biography);
    assert.deepEqual(parsed.get("URL"), urls);
});
