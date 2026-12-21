(function () {
    "use strict";

    const textEncoder = new TextEncoder();

    const profile = Object.freeze({
        minimumVersion: 1,
        maximumVersion: 40,
        minimumErrorCorrection: "M",
        asciiCapacity: 2331,
        unicodeCapacity: 2330,
        utf8Eci: 26,
        quietZone: 4
    });

    class QrCapacityError extends RangeError {
        constructor(byteLength, maximumBytes) {
            super(
                `QR payload requires ${byteLength} UTF-8 bytes; ` +
                `the supported maximum is ${maximumBytes}.`
            );

            this.name = "QrCapacityError";
            this.code = "QR_CAPACITY_EXCEEDED";
            this.byteLength = byteLength;
            this.maximumBytes = maximumBytes;
        }
    }

    function encodePayload(payload, mode) {
        if (
            typeof payload !== "string" ||
            !payload ||
            !payload.isWellFormed()
        ) {
            throw new TypeError("Invalid QR payload.");
        }

        const bytes = textEncoder.encode(payload);

        const usesEci = bytes.some(byte => byte > 127);

        const maximumBytes = usesEci
            ? profile.unicodeCapacity
            : profile.asciiCapacity;

        if (bytes.length > maximumBytes) {
            throw new QrCapacityError(
                bytes.length,
                maximumBytes
            );
        }

        const library = window.qrcodegen;

        if (!library?.QrCode || !library?.QrSegment) {
            throw new Error("Local QR encoder unavailable.");
        }

        const segments = [];

        if (usesEci) {
            segments.push(
                library.QrSegment.makeEci(profile.utf8Eci)
            );
        }

        segments.push(
            library.QrSegment.makeBytes(Array.from(bytes))
        );

        const qr = library.QrCode.encodeSegments(
            segments,
            library.QrCode.Ecc.MEDIUM,
            profile.minimumVersion,
            profile.maximumVersion,
            -1,
            true
        );

        const matrix = [];

        for (let y = 0; y < qr.size; y++) {
            const row = [];

            for (let x = 0; x < qr.size; x++) {
                row.push(qr.getModule(x, y));
            }

            matrix.push(Object.freeze(row));
        }

        return Object.freeze({
            mode,
            payload,
            byteLength: bytes.length,
            maximumBytes,
            usesEci,
            version: qr.version,
            size: qr.size,
            mask: qr.mask,
            errorCorrection: ["L", "M", "Q", "H"][
                qr.errorCorrectionLevel.ordinal
            ],
            quietZone: profile.quietZone,
            matrix: Object.freeze(matrix)
        });
    }

    function encodeContact() {
        return encodePayload(
            window.FollowVCardSerializer.serializeSelectedContact(),
            "contact"
        );
    }

    function normalizeLandingUrl(raw) {
        const model = window.FollowContactModel;
        const canonical = model.normalizeWebsite(raw);
        const parsed = new URL(canonical);
        const host = parsed.hostname.toLowerCase();

        if (
            parsed.protocol !== "https:" ||
            host === "localhost" ||
            host.endsWith(".localhost") ||
            host === "127.0.0.1" ||
            host === "[::1]"
        ) {
            throw new TypeError("Enter a public HTTPS landing-page URL.");
        }

        return canonical;
    }

    function encodeLandingPage(raw) {
        return encodePayload(normalizeLandingUrl(raw), "landing");
    }

    function encodeWebsite(linkIndex) {
        const selection =
            window.FollowDisclosure.getSelectedContact();

        if (!selection) {
            throw new TypeError(
                "A validated sharing selection is required."
            );
        }

        const model = window.FollowContactModel;
        const contact = model.normalizeContact(selection, true);

        if (
            !Number.isInteger(linkIndex) ||
            linkIndex < 0 ||
            linkIndex >= contact.links.length
        ) {
            throw new RangeError(
                "A valid selected website is required."
            );
        }

        return encodePayload(
            model.normalizeWebsite(
                contact.links[linkIndex].url
            ),
            "website"
        );
    }

    Object.defineProperty(window, "FollowQrEncoder", {
        value: Object.freeze({
            profile,
            encodeContact,
            encodeWebsite,
            normalizeLandingUrl,
            encodeLandingPage
        })
    });
})();
