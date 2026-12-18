import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const source = readFileSync(
    new URL("../../assets/js/contact-model.js", import.meta.url),
    "utf8"
);

const context = createContext({ window: {}, URL });

runInContext(source, context);

function normalize(input, required = false) {
    context.inputJson = JSON.stringify(input);
    context.requireIdentity = required;

    return runInContext(
        "window.FollowContactModel.normalizeContact(JSON.parse(inputJson), requireIdentity)",
        context
    );
}

test("Empty contact draft and immutable defaults", () => {
    const contact = normalize({});

    assert.equal(contact.displayName, "");
    assert.equal(contact.email, "");
    assert.equal(contact.links.length, 0);
    assert.ok(Object.isFrozen(contact));
    assert.ok(Object.isFrozen(contact.links));
});

test("Essential identity required only at sharing boundary", () => {
    assert.throws(
        () => normalize({}, true),
        /displayName/
    );

    assert.equal(
        normalize({ displayName: " Alex Morgan " }, true).displayName,
        "Alex Morgan"
    );
});

test("Unicode and multiline text are preserved", () => {
    const contact = normalize({
        displayName: "Jos\u00e9 Morgan",
        biography: "First line\r\nSecond line",
        organization: "<Example Organization>"
    });

    assert.equal(contact.displayName, "Jos\u00e9 Morgan");
    assert.equal(contact.biography, "First line\nSecond line");
    assert.equal(contact.organization, "<Example Organization>");
});

test("Malformed contact types are rejected", () => {
    for (const input of [
        null,
        [],
        "invalid",
        { displayName: 123 },
        { email: null },
        { links: {} }
    ]) {
        assert.throws(() => normalize(input));
    }
});

test("Unknown and prototype-related properties are rejected", () => {
    for (const input of [
        { unexpected: "value" },
        JSON.parse('{"__proto__":{"admin":true}}'),
        { constructor: "invalid" },
        { prototype: "invalid" }
    ]) {
        assert.throws(() => normalize(input), /Unexpected property/);
    }
});

test("Control characters and malformed Unicode are rejected", () => {
    for (const value of [
        "Alex\nMorgan",
        "Alex\rMorgan",
        "Alex" + String.fromCharCode(0),
        String.fromCharCode(0xd800)
    ]) {
        assert.throws(() => normalize({ displayName: value }));
    }
});

test("Field length boundaries are enforced", () => {
    assert.equal(
        normalize({ displayName: "A".repeat(120) }).displayName.length,
        120
    );

    assert.throws(
        () => normalize({ displayName: "A".repeat(121) }),
        /Maximum length/
    );

    assert.throws(
        () => normalize({ biography: "A".repeat(1001) }),
        /Maximum length/
    );
});

test("Email and telephone format validation", () => {
    const contact = normalize({
        email: "alex@example.com",
        telephone: "+1 (202) 555-0100"
    });

    assert.equal(contact.email, "alex@example.com");
    assert.equal(contact.telephone, "+1 (202) 555-0100");

    assert.throws(() => normalize({ email: "invalid-email" }));
    assert.throws(() => normalize({ telephone: "invalid-phone" }));
});

test("Website normalization and unsafe URL rejection", () => {
    const contact = normalize({
        links: [{
            label: "Website",
            url: "https://EXAMPLE.COM"
        }]
    });

    assert.equal(contact.links[0].url, "https://example.com/");
    assert.ok(Object.isFrozen(contact.links[0]));

    for (const url of [
        // eslint-disable-next-line no-script-url -- Synthetic rejection test data only.
        "javascript:alert(1)",
        "data:text/html,example",
        "file:///example",
        "//example.com",
        "https://user:password@example.com",
        "https://example.com/a b",
        "https://",
        "https://example.com\\path"
    ]) {
        assert.throws(() => normalize({
            links: [{ label: "Website", url }]
        }));
    }
});

test("Link collection and entry boundaries", () => {
    const link = {
        label: "Website",
        url: "https://example.com/"
    };

    assert.equal(
        normalize({ links: Array(10).fill(link) }).links.length,
        10
    );

    assert.throws(
        () => normalize({ links: Array(11).fill(link) })
    );

    assert.throws(
        () => normalize({ links: [{ ...link, label: "" }] })
    );

    assert.throws(
        () => normalize({ links: [{ ...link, extra: true }] })
    );
});
