(function () {
    "use strict";

    const model = window.FollowContactModel;
    const disclosure = window.FollowDisclosure;
    const serializer = window.FollowVCardSerializer;
    const encoder = window.FollowQrEncoder;
    const generator = window.FollowArtifactGenerator;
    const images = window.FollowContactImages;
    const textEncoder = new TextEncoder();

    const labels = Object.freeze({
        displayName: "Display name",
        givenName: "Given name",
        familyName: "Family name",
        organization: "Organization",
        department: "Department",
        jobTitle: "Job title",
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

    let revision = 0;
    let phase = "unavailable";
    let snapshot = null;
    let pending = false;
    let ready = new Map();
    let landingUrl = "";

    function invalidate(nextPhase = "invalidated") {
        revision++;

        for (const artifact of ready.values()) {
            URL.revokeObjectURL(artifact.url);
        }

        ready = new Map();
        snapshot = null;
        phase = nextPhase;
    }

    function captureHtml() {
        const card =
            window.FollowHTMLCardSerializer.captureSelectedContact();

        const included = [];

        function include(label, value) {
            included.push(Object.freeze({ label, value }));
        }

        for (const [field, label] of Object.entries(labels)) {
            if (card.contact[field]) {
                include(label, card.contact[field]);
            }
        }

        for (const link of card.contact.links) {
            include("Website label", link.label);
            include("Website URL", link.url);
        }

        for (const [key, image] of Object.entries(card.images)) {
            include(
                imageLabels[key],
                `Selected PNG image (${image.width} x ${image.height})`
            );
        }

        include("Contact card theme", card.cardTheme);
        include("Contact card accent", card.cardAccent || "Preset default");
        if (card.attributionEnabled) {
            include("Landing page attribution", "Created using 4o11o. (https://port-zero-cyber.github.io/connect/create/)");
        }

        const review = Object.freeze({
            mode: "html",
            linkIndex: null,
            payload: card.payload,
            included: Object.freeze(included),
            excluded: Object.freeze([
                "Application presentation theme",
                ...(!card.attributionEnabled ? ["Landing page attribution (disabled)"] : [])
            ]),
            byteLength: textEncoder.encode(card.payload).length,
            maximumBytes: null,
            withinCapacity: true
        });

        return Object.freeze({
            review,
            key: JSON.stringify({
                mode: "html",
                payload: card.payload
            })
        });
    }

    function capture(mode, linkIndex) {
        if (mode === "html") {
            return captureHtml();
        }
        if (mode !== "landing" && (!["contact", "website", "vcf"].includes(mode))) {
            throw new TypeError("Unsupported artifact mode.");
        }

        const selected = disclosure.getSelectedContact();

        if (mode !== "landing" && !selected) {
            throw new TypeError(
                "A validated sharing selection is required."
            );
        }

        const contact = mode === "landing"
            ? null
            : model.normalizeContact(selected, true);

        const selectedImages = mode === "landing"
            ? []
            : Object.keys(images.getSelectedImages()).sort();

        const included = [];
        const excluded = [];

        function include(label, value) {
            included.push(Object.freeze({ label, value }));
        }

        let payload;

        if (mode === "landing") {
            linkIndex = null;
            payload = encoder.normalizeLandingUrl(landingUrl);
            include("Published landing-page destination", payload);
            excluded.push("Contact details, biography, photographs, logos and website links are not encoded in this QR.");
        } else if (mode === "website") {
            if (
                !Number.isInteger(linkIndex) ||
                linkIndex < 0 ||
                linkIndex >= contact.links.length
            ) {
                throw new RangeError(
                    "Select a valid shared website."
                );
            }

            payload = model.normalizeWebsite(
                contact.links[linkIndex].url
            );

            include("Website destination", payload);

            for (const [field, label] of Object.entries(labels)) {
                if (contact[field]) {
                    excluded.push(label);
                }
            }

            if (contact.links.length > 1) {
                excluded.push("Other selected website URLs");
            }
        } else {
            linkIndex = null;
            payload = serializer.serializeSelectedContact();

            for (const [field, label] of Object.entries(labels)) {
                if (contact[field]) {
                    include(label, contact[field]);
                }
            }

            for (const link of contact.links) {
                include("Website URL", link.url);
            }
        }

        if (contact && contact.links.length > 0) {
            excluded.push("Custom website labels");
        }

        for (const key of selectedImages) {
            excluded.push(
                imageLabels[key] || "Selected image"
            );
        }

        const bytes = textEncoder.encode(payload);
        const usesEci = bytes.some(byte => byte > 127);

        const maximumBytes = mode === "vcf"
            ? null
            : usesEci
                ? encoder.profile.unicodeCapacity
                : encoder.profile.asciiCapacity;

        const review = Object.freeze({
            mode,
            linkIndex,
            payload,
            included: Object.freeze(included),
            excluded: Object.freeze(excluded),
            byteLength: bytes.length,
            maximumBytes,
            withinCapacity:
                maximumBytes === null ||
                bytes.length <= maximumBytes
        });

        return Object.freeze({
            review,
            key: JSON.stringify({
                mode,
                linkIndex,
                payload,
                contact,
                selectedImages
            })
        });
    }

    function setLandingUrl(value) {
        if (typeof value !== "string" || value.length > 2048) {
            throw new TypeError("Invalid landing-page URL input.");
        }

        if (landingUrl !== value) {
            landingUrl = value;
            invalidate();
        }
    }

    function current() {
        if (!snapshot) {
            return false;
        }

        try {
            const candidate = capture(
                snapshot.review.mode,
                snapshot.review.linkIndex
            );

            if (candidate.key === snapshot.key) {
                return true;
            }
        } catch {
            // Invalid or unavailable selections fail closed.
        }

        invalidate();

        return false;
    }

    function review(mode, linkIndex = null) {
        invalidate();

        try {
            snapshot = capture(mode, linkIndex);
            phase = "review-required";

            return snapshot.review;
        } catch (error) {
            phase = "unavailable";
            throw error;
        }
    }

    function authorize(reviewed, acknowledged) {
        if (
            !current() ||
            phase !== "review-required" ||
            reviewed !== snapshot.review ||
            acknowledged !== true
        ) {
            throw new Error(
                "Current disclosure review and acknowledgment required."
            );
        }

        if (!reviewed.withinCapacity) {
            throw new RangeError(
                "QR capacity exceeded. Revise selections or use VCF."
            );
        }

        phase = "authorized";
    }

    function validateArtifact(artifact, mode, format) {
        const expectedName = format === "vcf" || format === "html"
            ? `4o11o-contact.${format}`
            : `4o11o-${mode}-qr.${format}`;

        const expectedType = {
            png: "image/png",
            svg: "image/svg+xml",
            vcf: "text/vcard;charset=utf-8",
            html: "text/html;charset=utf-8"
        }[format];

        if (
            !artifact ||
            artifact.filename !== expectedName ||
            !(artifact.blob instanceof Blob) ||
            artifact.blob.type !== expectedType ||
            artifact.blob.size === 0
        ) {
            throw new Error("Invalid generated artifact.");
        }
    }

    async function generate() {
        if (pending) {
            throw new Error("Artifact generation already pending.");
        }

        if (!current() || phase !== "authorized") {
            throw new Error("Current artifact authorization required.");
        }

        const generation = revision;
        const reviewed = snapshot.review;
        const candidates = new Map();

        pending = true;
        phase = "generating";

        function stillCurrent() {
            return generation === revision && current();
        }

        try {
            if (reviewed.mode === "vcf" || reviewed.mode === "html") {
                const format = reviewed.mode;

                const file = format === "vcf"
                    ? generator.createVcf()
                    : generator.createHtml();

                validateArtifact(file, reviewed.mode, format);

                const actual = new Uint8Array(
                    await file.blob.arrayBuffer()
                );

                const expected = textEncoder.encode(
                    reviewed.payload
                );

                if (
                    actual.length !== expected.length ||
                    actual.some((byte, index) =>
                        byte !== expected[index]
                    )
                ) {
                    throw new Error(
                        `Generated ${format.toUpperCase()} payload mismatch.`
                    );
                }

                candidates.set(format, file);
            } else {
                const qr = reviewed.mode === "contact"
                    ? encoder.encodeContact()
                    : reviewed.mode === "landing"
                        ? encoder.encodeLandingPage(reviewed.payload)
                        : encoder.encodeWebsite(reviewed.linkIndex);

                if (
                    qr.mode !== reviewed.mode ||
                    qr.payload !== reviewed.payload
                ) {
                    throw new Error(
                        "Generated QR payload mismatch."
                    );
                }

                const svg = generator.createSvg(qr);

                validateArtifact(svg, reviewed.mode, "svg");

                candidates.set("svg", svg);

                const png = await generator.createPng(qr);

                validateArtifact(png, reviewed.mode, "png");

                candidates.set("png", png);
            }

            if (!stillCurrent()) {
                return false;
            }

            const created = new Map();

            try {
                for (const [format, artifact] of candidates) {
                    const url = URL.createObjectURL(artifact.blob);

                    created.set(format, Object.freeze({
                        url,
                        filename: artifact.filename,
                        type: artifact.blob.type
                    }));
                }
            } catch (error) {
                for (const artifact of created.values()) {
                    URL.revokeObjectURL(artifact.url);
                }

                throw error;
            }

            ready = created;
            phase = "ready";

            return true;
        } catch (error) {
            if (!stillCurrent()) {
                return false;
            }

            invalidate("failed");

            throw error;
        } finally {
            pending = false;
        }
    }

    function getState() {
        current();

        return Object.freeze({
            phase,
            busy: pending,
            review: snapshot?.review || null,
            formats: Object.freeze([...ready.keys()])
        });
    }

    function getReadyArtifact(format) {
        if (!current() || phase !== "ready") {
            return null;
        }

        return ready.get(format) || null;
    }

    Object.defineProperty(window, "FollowArtifactController", {
        value: Object.freeze({
            setLandingUrl,
            review,
            authorize,
            generate,
            getState,
            getReadyArtifact,
            invalidate() {
                invalidate();
            },
            reset() {
                landingUrl = "";
                invalidate("unavailable");
            }
        })
    });
})();
