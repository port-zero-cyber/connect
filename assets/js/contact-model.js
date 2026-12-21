(function () {
    "use strict";

    const MAX_LINKS = 10;

    const fieldLimits = Object.freeze({
        displayName: 120,
        givenName: 80,
        familyName: 80,
        organization: 160,
        jobTitle: 120,
        department: 120,
        email: 254,
        telephone: 50,
        streetAddress: 240,
        city: 100,
        region: 100,
        postalCode: 30,
        country: 100,
        biography: 1000,
        conference: 160
    });

    function fail(field, reason) {
        throw new TypeError(`${field}: ${reason}`);
    }

    function validateRecord(value, allowed, field) {
        if (
            value === null ||
            typeof value !== "object" ||
            Object.getPrototypeOf(value) !== Object.prototype
        ) {
            fail(field, "Expected a plain object.");
        }

        for (const key of Reflect.ownKeys(value)) {
            if (!allowed.includes(key)) {
                fail(field, "Unexpected property.");
            }

            const descriptor = Object.getOwnPropertyDescriptor(value, key);

            if (!Object.hasOwn(descriptor, "value")) {
                fail(field, "Accessor properties are not supported.");
            }
        }
    }

    function normalizeText(value, field, maximum, multiline = false) {
        if (typeof value !== "string") {
            fail(field, "Expected text.");
        }

        if (value.length > maximum) {
            fail(field, "Maximum length exceeded.");
        }

        if (!value.isWellFormed()) {
            fail(field, "Invalid Unicode.");
        }

        const text = multiline
            ? value.replace(/\r\n?/g, "\n")
            : value;

        for (const character of text) {
            const code = character.codePointAt(0);

            const control =
                code < 32 ||
                (code >= 127 && code <= 159);

            if (control && !(multiline && code === 10)) {
                fail(field, "Unsupported control character.");
            }
        }

        return text.trim();
    }

    function normalizeWebsite(value) {
        const text = normalizeText(value, "url", 2048);

        if (
            !/^https?:\/\//i.test(text) ||
            /\s/.test(text) ||
            text.includes("\\")
        ) {
            fail("url", "Expected an HTTP or HTTPS website URL.");
        }

        let parsed;

        try {
            parsed = new URL(text);
        } catch {
            fail("url", "Invalid website URL.");
        }

        if (
            !["http:", "https:"].includes(parsed.protocol) ||
            !parsed.hostname ||
            parsed.username ||
            parsed.password
        ) {
            fail("url", "Unsupported website destination.");
        }

        if (parsed.href.length > 2048) {
            fail("url", "Maximum URL length exceeded.");
        }

        return parsed.href;
    }

    function normalizeLinks(value) {
        if (!Array.isArray(value) || value.length > MAX_LINKS) {
            fail("links", "Invalid link collection.");
        }

        const links = [];

        for (const entry of value) {
            validateRecord(entry, ["label", "url"], "link");

            const label = normalizeText(entry.label, "label", 80);

            if (!label) {
                fail("label", "A link label is required.");
            }

            links.push(Object.freeze({
                label,
                url: normalizeWebsite(entry.url)
            }));
        }

        return Object.freeze(links);
    }

    function normalizeContact(input = {}, requireIdentity = false) {
        validateRecord(
            input,
            [...Object.keys(fieldLimits), "links"],
            "contact"
        );

        if (typeof requireIdentity !== "boolean") {
            fail("contact", "Invalid identity requirement.");
        }

        const contact = {};

        for (const [field, maximum] of Object.entries(fieldLimits)) {
            const value = Object.hasOwn(input, field)
                ? input[field]
                : "";

            contact[field] = normalizeText(
                value,
                field,
                maximum,
                field === "biography" || field === "streetAddress"
            );
        }

        if (requireIdentity && !contact.displayName) {
            fail("displayName", "A display name is required.");
        }

        if (
            contact.email &&
            !/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(contact.email)
        ) {
            fail("email", "Enter an email address such as name@example.com.");
        }

        if (
            contact.telephone &&
            (!/^\+?[0-9(). -]+$/.test(contact.telephone) ||
             !/[0-9]/.test(contact.telephone))
        ) {
            fail("telephone",
                "Enter a telephone number using digits, optionally " +
                "with +, spaces, parentheses, periods or hyphens. " +
                "Example: +1 (555) 010-2040.");
        }

        contact.links = normalizeLinks(
            Object.hasOwn(input, "links") ? input.links : []
        );

        return Object.freeze(contact);
    }

    Object.defineProperty(window, "FollowContactModel", {
        value: Object.freeze({
            normalizeContact,
            normalizeWebsite,
            fieldLimits,
            MAX_LINKS
        })
    });
})();
