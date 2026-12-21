(function () {
    "use strict";

    const SCALE = 8;
    const QUIET_ZONE = 4;

    function validateQr(qr) {
        if (
            !qr ||
            !["contact", "website", "landing"].includes(qr.mode) ||
            !Number.isInteger(qr.version) ||
            qr.version < 1 ||
            qr.version > 40 ||
            qr.size !== qr.version * 4 + 17 ||
            qr.quietZone !== QUIET_ZONE ||
            !Array.isArray(qr.matrix) ||
            qr.matrix.length !== qr.size
        ) {
            throw new TypeError("Invalid QR matrix.");
        }

        for (const row of qr.matrix) {
            if (!Array.isArray(row) || row.length !== qr.size) {
                throw new TypeError("Invalid QR matrix row.");
            }

            for (const module of row) {
                if (typeof module !== "boolean") {
                    throw new TypeError("Invalid QR module.");
                }
            }
        }

        return qr.size + QUIET_ZONE * 2;
    }

    function filename(mode, extension) {
        const prefix = mode === "contact"
            ? "4o11o-contact-qr"
            : mode === "landing"
                ? "4o11o-landing-qr"
                : "4o11o-website-qr";

        return `${prefix}.${extension}`;
    }

    function artifact(name, blob) {
        return Object.freeze({
            filename: name,
            blob
        });
    }

    function createSvg(qr) {
        const modules = validateQr(qr);
        const pixels = modules * SCALE;
        const paths = [];

        for (let y = 0; y < qr.size; y++) {
            for (let x = 0; x < qr.size; x++) {
                if (qr.matrix[y][x]) {
                    paths.push(
                        `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`
                    );
                }
            }
        }

        const source =
            `<svg xmlns="http://www.w3.org/2000/svg" ` +
            `width="${pixels}" height="${pixels}" ` +
            `viewBox="0 0 ${modules} ${modules}" ` +
            `shape-rendering="crispEdges">` +
            `<rect width="${modules}" height="${modules}" fill="#FFFFFF"/>` +
            `<path fill="#000000" d="${paths.join("")}"/>` +
            `</svg>`;

        return artifact(
            filename(qr.mode, "svg"),
            new Blob([source], {
                type: "image/svg+xml"
            })
        );
    }

    async function createPng(qr) {
        const modules = validateQr(qr);
        const pixels = modules * SCALE;
        const name = filename(qr.mode, "png");

        const canvas = document.createElement("canvas");

        canvas.width = pixels;
        canvas.height = pixels;

        try {
            const context = canvas.getContext("2d");

            if (!context) {
                throw new Error("PNG rendering unavailable.");
            }

            context.imageSmoothingEnabled = false;
            context.fillStyle = "#FFFFFF";
            context.fillRect(0, 0, pixels, pixels);

            context.fillStyle = "#000000";

            for (let y = 0; y < qr.size; y++) {
                for (let x = 0; x < qr.size; x++) {
                    if (qr.matrix[y][x]) {
                        context.fillRect(
                            (x + QUIET_ZONE) * SCALE,
                            (y + QUIET_ZONE) * SCALE,
                            SCALE,
                            SCALE
                        );
                    }
                }
            }

            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob(result => {
                    if (!result || result.type !== "image/png") {
                        reject(new Error("PNG generation failed."));
                        return;
                    }

                    resolve(result);
                }, "image/png");
            });

            return artifact(name, blob);
        } finally {
            canvas.width = 0;
            canvas.height = 0;
        }
    }

    function createVcf() {
        const payload =
            window.FollowVCardSerializer.serializeSelectedContact();

        return artifact(
            "4o11o-contact.vcf",
            new Blob([payload], {
                type: "text/vcard;charset=utf-8"
            })
        );
    }

    function createHtml() {
        const payload =
            window.FollowHTMLCardSerializer.serializeSelectedContact();

        return artifact(
            "4o11o-contact.html",
            new Blob([payload], {
                type: "text/html;charset=utf-8"
            })
        );
    }

    Object.defineProperty(window, "FollowArtifactGenerator", {
        value: Object.freeze({
            createSvg,
            createPng,
            createVcf,
            createHtml
        })
    });
})();
