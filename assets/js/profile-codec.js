(function () {
    "use strict";

    const model = window.FollowContactModel;

    const FORMAT = "4o11o-profile";
    const VERSION = 1;
    const MAX_FILE_BYTES = 5 * 1024 * 1024;
    const MAX_IMAGE_CHARACTERS = 2 * 1024 * 1024;
    const MAX_IMAGE_DIMENSION = 512;
    const MAX_DEPTH = 8;

    const fieldNames = Object.freeze(
        Object.keys(model.fieldLimits)
    );

    const imageNames = Object.freeze([
        "profilePhoto", "organizationLogo", "organizationLogo2"
    ]);

    const themeBackgrounds = Object.freeze({
        default: "#F8FAFC",
        "professional-light": "#F1F5F9",
        "professional-dark": "#18181B",
        monochrome: "#F5F5F5"
    });

    const encoder = new TextEncoder();

    function fail(message) {
        throw new TypeError(message);
    }

    function record(value, allowed, required = allowed) {
        if (
            !value ||
            typeof value !== "object" ||
            Object.getPrototypeOf(value) !== Object.prototype
        ) {
            fail("Expected a plain profile object.");
        }

        for (const key of Reflect.ownKeys(value)) {
            if (!allowed.includes(key)) {
                fail("Unexpected profile property.");
            }

            const descriptor =
                Object.getOwnPropertyDescriptor(value, key);

            if (!Object.hasOwn(descriptor, "value")) {
                fail("Accessor properties are prohibited.");
            }
        }

        for (const key of required) {
            if (!Object.hasOwn(value, key)) {
                fail("Required profile property missing.");
            }
        }
    }

    function collection(value, maximum) {
        if (
            !Array.isArray(value) ||
            Object.getPrototypeOf(value) !== Array.prototype ||
            value.length > maximum ||
            Reflect.ownKeys(value).length !== value.length + 1
        ) {
            fail("Invalid profile collection.");
        }

        for (let index = 0; index < value.length; index++) {
            const descriptor =
                Object.getOwnPropertyDescriptor(value, String(index));

            if (!descriptor || !Object.hasOwn(descriptor, "value")) {
                fail("Invalid profile collection entry.");
            }
        }
    }

    function selection(value, allowed) {
        collection(value, allowed.length);

        const selected = new Set();

        for (const entry of value) {
            if (!allowed.includes(entry) || selected.has(entry)) {
                fail("Invalid or duplicate sharing selection.");
            }

            selected.add(entry);
        }

        return Object.freeze(
            allowed.filter(entry => selected.has(entry))
        );
    }

    function normalizeContact(value) {
        record(value, [...fieldNames, "links"]);

        collection(value.links, model.MAX_LINKS);

        for (const link of value.links) {
            record(link, ["label", "url"]);
        }

        return model.normalizeContact(value);
    }

    function normalizeImage(image) {
        record(image, [
            "mimeType", "width", "height", "dataURL"
        ]);

        const prefix = "data:image/png;base64,";

        if (
            image.mimeType !== "image/png" ||
            !Number.isInteger(image.width) ||
            !Number.isInteger(image.height) ||
            image.width < 1 ||
            image.height < 1 ||
            image.width > MAX_IMAGE_DIMENSION ||
            image.height > MAX_IMAGE_DIMENSION ||
            typeof image.dataURL !== "string" ||
            !image.dataURL.startsWith(prefix)
        ) {
            fail("Invalid profile image descriptor.");
        }

        const encoded = image.dataURL.slice(prefix.length);

        if (
            encoded.length < 32 ||
            encoded.length > MAX_IMAGE_CHARACTERS ||
            encoded.length % 4 !== 0 ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
        ) {
            fail("Invalid profile PNG encoding.");
        }

        const header = window.atob(encoded.slice(0, 32));
        const signature = [137, 80, 78, 71, 13, 10, 26, 10];

        function uint32(offset) {
            let result = 0;

            for (let index = offset; index < offset + 4; index++) {
                result = result * 256 + header.charCodeAt(index);
            }

            return result;
        }

        if (
            !signature.every((byte, index) =>
                header.charCodeAt(index) === byte
            ) ||
            uint32(8) !== 13 ||
            header.slice(12, 16) !== "IHDR" ||
            uint32(16) !== image.width ||
            uint32(20) !== image.height
        ) {
            fail("Invalid profile PNG header.");
        }

        return Object.freeze({
            mimeType: "image/png",
            width: image.width,
            height: image.height,
            dataURL: image.dataURL
        });
    }

    function normalizeImages(value) {
        record(value, imageNames, []);

        const images = {};

        for (const key of imageNames) {
            if (Object.hasOwn(value, key)) {
                images[key] = normalizeImage(value[key]);
            }
        }

        return Object.freeze(images);
    }

    function luminance(color) {
        const channels = [1, 3, 5].map(offset => {
            const value = Number.parseInt(
                color.slice(offset, offset + 2), 16
            ) / 255;

            return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
        });

        return channels[0] * 0.2126 +
            channels[1] * 0.7152 +
            channels[2] * 0.0722;
    }

    function contrast(first, second) {
        const a = luminance(first);
        const b = luminance(second);

        return (Math.max(a, b) + 0.05) /
            (Math.min(a, b) + 0.05);
    }

    function normalizeTheme(theme, accent) {
        if (
            typeof theme !== "string" ||
            !Object.hasOwn(themeBackgrounds, theme)
        ) {
            fail("Unsupported profile theme.");
        }

        if (
            typeof accent !== "string" ||
            (accent !== "" && !/^#[0-9a-fA-F]{6}$/.test(accent))
        ) {
            fail("Invalid profile accent.");
        }

        const normalized = accent.toUpperCase();

        const surface = theme === "professional-dark"
            ? "#27272A"
            : "#FFFFFF";

        if (
            normalized &&
            (
                contrast(normalized, themeBackgrounds[theme]) < 4.5 ||
                contrast(normalized, surface) < 4.5
            )
        ) {
            fail("Insufficient profile accent contrast.");
        }

        return normalized;
    }

    function normalizeThemes(value) {
        record(value, [
            "builderTheme",
            "builderAccent",
            "cardTheme",
            "cardAccent"
        ]);

        return Object.freeze({
            builderTheme: value.builderTheme,
            builderAccent: normalizeTheme(
                value.builderTheme, value.builderAccent
            ),
            cardTheme: value.cardTheme,
            cardAccent: normalizeTheme(
                value.cardTheme, value.cardAccent
            )
        });
    }

    function normalizeProfile(value) {
        record(value, [
            "format", "version", "contact",
            "sharing", "images", "themes", "attribution"
        ], [
            "format", "version", "contact", "sharing", "images", "themes"
        ]);

        if (value.format !== FORMAT || value.version !== VERSION) {
            fail("Unsupported profile format or version.");
        }

        const contact = normalizeContact(value.contact);
        const images = normalizeImages(value.images);
        const themes = normalizeThemes(value.themes);
        let attribution = Object.freeze({ enabled: true });

        if (Object.hasOwn(value, "attribution")) {
            record(value.attribution, ["enabled"]);
            if (typeof value.attribution.enabled !== "boolean") {
                fail("Invalid profile attribution preference.");
            }
            attribution = Object.freeze({ enabled: value.attribution.enabled });
        }

        record(value.sharing, ["fields", "links", "images"]);

        const sharing = Object.freeze({
            fields: selection(value.sharing.fields, fieldNames),

            links: selection(
                value.sharing.links,
                contact.links.map((_, index) => index)
            ),

            images: selection(
                value.sharing.images,
                Object.keys(images)
            )
        });

        return Object.freeze({
            format: FORMAT,
            version: VERSION,
            contact,
            sharing,
            images,
            themes,
            attribution
        });
    }

    // Bounded structural inspection before native JSON parsing.
    // Decode property names individually to detect escaped duplicates.
    function inspectJSON(text) {
        let offset = 0;

        function whitespace() {
            while (
                offset < text.length &&
                " \t\r\n".includes(text[offset])
            ) {
                offset++;
            }
        }

        function take(character) {
            whitespace();

            if (text[offset] !== character) {
                return false;
            }

            offset++;

            return true;
        }

        function stringToken() {
            whitespace();

            if (text[offset] !== '"') {
                fail("Malformed profile JSON string.");
            }

            const start = offset++;

            while (offset < text.length) {
                const character = text[offset++];

                if (character === '"') {
                    return text.slice(start, offset);
                }

                if (character === "\\") {
                    if (offset >= text.length) {
                        break;
                    }

                    offset++;
                } else if (character.charCodeAt(0) < 32) {
                    fail("Malformed profile JSON string.");
                }
            }

            fail("Unterminated profile JSON string.");
        }

        function value(depth) {
            whitespace();

            if (text[offset] === "{") {
                if (depth > MAX_DEPTH) {
                    fail("Profile JSON nesting limit exceeded.");
                }

                offset++;

                const keys = new Set();

                if (take("}")) {
                    return;
                }

                do {
                    const token = stringToken();

                    if (token.length > 386) {
                        fail("Profile property name too long.");
                    }

                    const key = JSON.parse(token);

                    if (key.length > 64 || keys.size >= 32) {
                        fail("Profile object limit exceeded.");
                    }

                    if (keys.has(key)) {
                        fail("Duplicate JSON property.");
                    }

                    keys.add(key);

                    if (!take(":")) {
                        fail("Malformed profile JSON object.");
                    }

                    value(depth + 1);
                } while (take(","));

                if (!take("}")) {
                    fail("Malformed profile JSON object.");
                }
            } else if (text[offset] === "[") {
                if (depth > MAX_DEPTH) {
                    fail("Profile JSON nesting limit exceeded.");
                }

                offset++;

                if (take("]")) {
                    return;
                }

                let count = 0;

                do {
                    if (++count > 16) {
                        fail("Profile JSON array limit exceeded.");
                    }

                    value(depth + 1);
                } while (take(","));

                if (!take("]")) {
                    fail("Malformed profile JSON array.");
                }
            } else if (text[offset] === '"') {
                stringToken();
            } else {
                const start = offset;

                while (
                    offset < text.length &&
                    !" \t\r\n,]}".includes(text[offset])
                ) {
                    offset++;
                }

                if (offset === start) {
                    fail("Malformed profile JSON value.");
                }
            }
        }

        value(1);
        whitespace();

        if (offset !== text.length) {
            fail("Unexpected trailing profile content.");
        }
    }

    function serializeProfile(value) {
        const profile = normalizeProfile(value);

        const text = JSON.stringify(profile, null, 2) + "\n";

        if (encoder.encode(text).length > MAX_FILE_BYTES) {
            fail("Profile file size limit exceeded.");
        }

        return text;
    }

    function parseProfile(bytes) {
        if (
            !(bytes instanceof Uint8Array) ||
            bytes.byteLength < 1 ||
            bytes.byteLength > MAX_FILE_BYTES
        ) {
            fail("Invalid profile file size or byte input.");
        }

        if (
            bytes[0] === 239 &&
            bytes[1] === 187 &&
            bytes[2] === 191
        ) {
            fail("Profile UTF-8 BOM is unsupported.");
        }

        const text = new TextDecoder("utf-8", {
            fatal: true
        }).decode(bytes);

        inspectJSON(text);

        return normalizeProfile(JSON.parse(text));
    }

    Object.defineProperty(window, "FollowProfileCodec", {
        value: Object.freeze({
            normalizeProfile,
            serializeProfile,
            parseProfile,

            limits: Object.freeze({
                format: FORMAT,
                version: VERSION,
                maximumFileBytes: MAX_FILE_BYTES,
                maximumImageCharacters: MAX_IMAGE_CHARACTERS,
                maximumImageDimension: MAX_IMAGE_DIMENSION,
                maximumDepth: MAX_DEPTH
            })
        })
    });
})();
