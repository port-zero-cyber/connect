(function () {
    "use strict";

    const encoder = new TextEncoder();
    const CRLF = "\r\n";
    const LINE_LIMIT = 75;

    function escapeText(value) {
        return value
            .replace(/\\/g, "\\\\")
            .replace(/\r\n|\r|\n/g, "\\n")
            .replace(/;/g, "\\;")
            .replace(/,/g, "\\,");
    }

    function structured(values) {
        return values.map(escapeText).join(";");
    }

    function foldLine(line) {
        const lines = [];

        let current = "";
        let bytes = 0;

        for (const character of line) {
            const length = encoder.encode(character).length;

            if (bytes + length > LINE_LIMIT) {
                lines.push(current);
                current = " ";
                bytes = 1;
            }

            current += character;
            bytes += length;
        }

        lines.push(current);

        return lines.join(CRLF);
    }

    function serializeSelectedContact() {
        const model = window.FollowContactModel;
        const selected = window.FollowDisclosure.getSelectedContact();

        if (!selected) {
            throw new TypeError(
                "A validated sharing selection is required."
            );
        }

        const contact = model.normalizeContact(selected, true);

        const lines = [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "FN:" + escapeText(contact.displayName),
            "N:" + structured([
                contact.familyName,
                contact.givenName,
                "",
                "",
                ""
            ])
        ];

        function appendText(property, value) {
            if (value) {
                lines.push(property + ":" + escapeText(value));
            }
        }

        if (contact.organization || contact.department) {
            lines.push(
                "ORG:" + structured([
                    contact.organization,
                    contact.department
                ])
            );
        }

        appendText("TITLE", contact.jobTitle);
        appendText("EMAIL", contact.email);
        appendText("TEL", contact.telephone);

        const address = [
            "",
            "",
            contact.streetAddress,
            contact.city,
            contact.region,
            contact.postalCode,
            contact.country
        ];

        if (address.some(Boolean)) {
            lines.push("ADR:" + structured(address));
        }

        for (const link of contact.links) {
            const uri = model.normalizeWebsite(link.url);

            lines.push("URL:" + uri);
        }

        const notes = [];

        if (contact.biography) {
            notes.push(contact.biography);
        }

        if (contact.conference) {
            notes.push("Conference: " + contact.conference);
        }

        appendText("NOTE", notes.join("\n"));

        lines.push("END:VCARD");

        return lines.map(foldLine).join(CRLF) + CRLF;
    }

    Object.defineProperty(window, "FollowVCardSerializer", {
        value: Object.freeze({
            serializeSelectedContact
        })
    });
})();
