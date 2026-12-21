(function () {
    "use strict";

    const labels = Object.freeze({
        givenName: "Given name",
        familyName: "Family name",
        organization: "Organization",
        jobTitle: "Job title",
        department: "Department",
        email: "Email address",
        telephone: "Telephone",
        streetAddress: "Street address",
        city: "City",
        region: "State or region",
        postalCode: "Postal code",
        country: "Country",
        biography: "Biography",
        conference: "Conference"
    });

    const imageLabels = Object.freeze({
        profilePhoto: "Profile photograph",
        organizationLogo: "Organization logo",
        organizationLogo2: "Additional organization logo"
    });

    const palettes = Object.freeze({
        default: Object.freeze({
            background: "#F8FAFC",
            surface: "#FFFFFF",
            text: "#111827",
            muted: "#475569",
            border: "#CBD5E1",
            accent: "#4F46E5",
            scheme: "light"
        }),
        "professional-light": Object.freeze({
            background: "#F1F5F9",
            surface: "#FFFFFF",
            text: "#0F172A",
            muted: "#475569",
            border: "#CBD5E1",
            accent: "#2563EB",
            scheme: "light"
        }),
        "professional-dark": Object.freeze({
            background: "#18181B",
            surface: "#27272A",
            text: "#FAFAFA",
            muted: "#D4D4D8",
            border: "#52525B",
            accent: "#A78BFA",
            scheme: "dark"
        }),
        monochrome: Object.freeze({
            background: "#F5F5F5",
            surface: "#FFFFFF",
            text: "#171717",
            muted: "#525252",
            border: "#D4D4D4",
            accent: "#262626",
            scheme: "light"
        })
    });

    const imagePrefix = "data:image/png;base64,";
    const maximumImageCharacters = 2 * 1024 * 1024;

    function escapeHTML(value) {
        return value
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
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

    function captureAppearance() {
        const preferences =
            window.FollowThemeController.getPreferences();

        const { cardTheme, cardAccent } = preferences;

        if (!Object.hasOwn(palettes, cardTheme)) {
            throw new TypeError("Unsupported card theme.");
        }

        const palette = palettes[cardTheme];

        if (
            typeof cardAccent !== "string" ||
            (cardAccent !== "" &&
                !/^#[0-9A-F]{6}$/.test(cardAccent))
        ) {
            throw new TypeError("Invalid card accent.");
        }

        if (
            cardAccent &&
            (
                contrast(cardAccent, palette.background) < 4.5 ||
                contrast(cardAccent, palette.surface) < 4.5
            )
        ) {
            throw new RangeError("Insufficient card accent contrast.");
        }

        return Object.freeze({
            cardTheme,
            cardAccent,
            palette: Object.freeze({
                ...palette,
                accent: cardAccent || palette.accent
            })
        });
    }

    function validateProcessedImage(image) {
        if (
            !image ||
            image.mimeType !== "image/png" ||
            !Number.isInteger(image.width) ||
            !Number.isInteger(image.height) ||
            image.width < 1 ||
            image.height < 1 ||
            image.width > 512 ||
            image.height > 512 ||
            typeof image.dataURL !== "string" ||
            !image.dataURL.startsWith(imagePrefix)
        ) {
            throw new TypeError("Invalid processed image.");
        }

        const encoded = image.dataURL.slice(imagePrefix.length);

        if (
            encoded.length < 32 ||
            encoded.length > maximumImageCharacters ||
            encoded.length % 4 !== 0 ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
        ) {
            throw new TypeError("Invalid processed PNG encoding.");
        }

        const header = window.atob(encoded.slice(0, 32));

        const signature = [137, 80, 78, 71, 13, 10, 26, 10];

        function readUint32(offset) {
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
            readUint32(8) !== 13 ||
            header.slice(12, 16) !== "IHDR" ||
            readUint32(16) !== image.width ||
            readUint32(20) !== image.height
        ) {
            throw new TypeError("Invalid processed PNG header.");
        }

        return Object.freeze({
            mimeType: "image/png",
            width: image.width,
            height: image.height,
            dataURL: image.dataURL
        });
    }

    function captureImages() {
        const selection =
            window.FollowContactImages.getSelectedImages();

        const result = {};

        for (const key of Object.keys(selection)) {
            if (!Object.hasOwn(imageLabels, key)) {
                throw new TypeError("Unsupported selected image.");
            }
        }

        for (const key of Object.keys(imageLabels)) {
            if (Object.hasOwn(selection, key)) {
                result[key] = validateProcessedImage(selection[key]);
            }
        }

        return Object.freeze(result);
    }

    function stylesheet(palette) {
        return `
* {
    box-sizing: border-box;
}

html {
    color-scheme: ${palette.scheme};
}

body {
    margin: 0;
    padding: 1rem;
    background: ${palette.surface};
    color: ${palette.text};
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 1rem;
    line-height: 1.6;
    overflow-wrap: anywhere;
}

main {
    max-width: 42rem;
    margin: 1rem auto;
    padding: clamp(1rem, 4vw, 2rem);
    background: ${palette.background};
    border: 1px solid ${palette.border};
    border-radius: 12px;
}

h1 {
    margin: 0 0 1rem;
    text-align: center;
    color: ${palette.accent};
    font-size: clamp(1.5rem, 5vw, 2rem);
}

h2 {
    font-size: 1.2rem;
}

dt {
    margin-top: 0.75rem;
    color: ${palette.muted};
    font-weight: 600;
}

dd {
    margin: 0;
    white-space: pre-wrap;
}

.images {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    margin-bottom: 1rem;
}

.images img {
    display: block;
    max-width: min(128px, 100%);
    max-height: 128px;
    width: auto;
    height: auto;
    object-fit: contain;
    border-radius: 8px;
}

a {
    color: ${palette.accent};
    text-decoration: underline;
}

a:focus-visible {
    outline: 3px solid ${palette.accent};
    outline-offset: 3px;
}

.link-cards {
    display: grid;
    gap: 1rem;
    margin: 1rem 0 0;
    padding: 0;
    list-style: none;
}

.link-cards li {
    min-width: 0;
}

.link-card,
.link-card:visited {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 48px;
    padding: 1rem;
    color: ${palette.text};
    background: ${palette.surface};
    border: 1px solid ${palette.border};
    border-radius: 10px;
    font-weight: 600;
    text-align: center;
    text-decoration: none;
}

.link-card:hover {
    border-color: ${palette.accent};
}

.notice {
    margin-top: 1.5rem;
    color: ${palette.muted};
    font-size: 0.875rem;
}

.attribution {
    margin: 1.5rem 0 0;
    text-align: center;
    color: ${palette.muted};
    font-size: 0.8125rem;
}

.attribution a {
    font-weight: 600;
}
`.trim();
    }

    function serialize(contact, images, appearance, attributionEnabled) {
        const lines = [
            "<!doctype html>",
            '<html lang="en">',
            "<head>",
            '<meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            '<meta name="referrer" content="no-referrer">',
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">',
            `<title>${escapeHTML(contact.displayName)} | Contact card</title>`,
            "<style>",
            stylesheet(appearance.palette),
            "</style>",
            "</head>",
            "<body>",
            "<main>",
            `<article data-theme="${appearance.cardTheme}">`
        ];

        if (Object.keys(images).length > 0) {
            lines.push('<div class="images">');

            for (const [key, image] of Object.entries(images)) {
                lines.push(
                    `<img src="${escapeHTML(image.dataURL)}" ` +
                    `alt="${imageLabels[key]}" ` +
                    `width="${image.width}" height="${image.height}">`
                );
            }

            lines.push("</div>");
        }

        lines.push(
            `<h1>${escapeHTML(contact.displayName)}</h1>`
        );

        const details = Object.entries(labels)
            .filter(([field]) => Boolean(contact[field]));

        if (details.length > 0) {
            lines.push("<dl>");

            for (const [field, label] of details) {
                lines.push(
                    `<dt>${label}</dt>`,
                    `<dd>${escapeHTML(contact[field])}</dd>`
                );
            }

            lines.push("</dl>");
        }

        if (contact.links.length > 0) {
            lines.push(
                "<section>",
                "<h2>Websites</h2>",
                '<ul class="link-cards">'
            );

            for (const link of contact.links) {
                const url = escapeHTML(
                    window.FollowContactModel.normalizeWebsite(link.url)
                );

                lines.push(
                    `<li><a class="link-card" href="${url}" tabindex="0" ` +
                    `rel="noopener noreferrer" referrerpolicy="no-referrer">` +
                    `${escapeHTML(link.label)}</a></li>`
                );
            }

            lines.push("</ul>", "</section>");
        }

        lines.push(
            '<p class="notice">Contact information is user-provided and unverified. ' +
                "This file contains readable, unencrypted information.</p>"
        );

        if (attributionEnabled) {
            lines.push(
                '<p class="attribution">Created using ' +
                '<a href="https://port-zero-cyber.github.io/connect/create/" ' +
                'target="_blank" rel="noopener noreferrer" tabindex="0" ' +
                'referrerpolicy="no-referrer">4o11o</a>.</p>'
            );
        }

        lines.push(
            "</article>",
            "</main>",
            "</body>",
            "</html>"
        );

        return lines.join("\n") + "\n";
    }

    function captureSelectedContact() {
        const selected =
            window.FollowDisclosure.getSelectedContact();

        if (!selected) {
            throw new TypeError(
                "A validated sharing selection is required."
            );
        }

        const contact =
            window.FollowContactModel.normalizeContact(selected, true);

        const images = captureImages();
        const appearance = captureAppearance();
        const attributionEnabled =
            window.FollowAttribution?.isEnabled() ?? true;

        if (typeof attributionEnabled !== "boolean") {
            throw new TypeError("Invalid attribution preference.");
        }

        return Object.freeze({
            contact,
            images,
            cardTheme: appearance.cardTheme,
            cardAccent: appearance.cardAccent,
            attributionEnabled,
            payload: serialize(contact, images, appearance, attributionEnabled)
        });
    }

    Object.defineProperty(window, "FollowHTMLCardSerializer", {
        value: Object.freeze({
            captureSelectedContact,

            serializeSelectedContact() {
                return captureSelectedContact().payload;
            }
        })
    });
})();
