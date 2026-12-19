import { test, expect } from "@playwright/test";
import jsQR from "jsqr";

const fixtureURL = new URL(
    "../fixtures/qr-artifacts.html",
    import.meta.url
).href;

async function openFixture(page) {
    const requests = [];

    page.on("request", request => {
        if (/^https?:\/\//i.test(request.url())) {
            requests.push(request.url());
        }
    });

    await page.route(/^https?:\/\//i, route => route.abort());
    await page.goto(fixtureURL);

    await expect(page).toHaveTitle(
        "4o11o QR Artifact Verification"
    );

    return requests;
}

async function select(page, selection) {
    await page.evaluate(value => {
        globalThis.FollowDisclosure = {
            getSelectedContact() {
                return value;
            }
        };
    }, selection);
}

async function renderArtifacts(page, mode) {
    return page.evaluate(async selectedMode => {
        const encoder = globalThis.FollowQrEncoder;
        const generator = globalThis.FollowArtifactGenerator;

        const qr = selectedMode === "contact"
            ? encoder.encodeContact()
            : encoder.encodeWebsite(0);

        const png = await generator.createPng(qr);
        const svg = generator.createSvg(qr);

        async function raster(blob) {
            const url = globalThis.URL.createObjectURL(blob);
            const image = new globalThis.Image();

            const canvas =
                globalThis.document.createElement("canvas");

            try {
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                    image.src = url;
                });

                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;

                const context = canvas.getContext("2d");

                context.drawImage(image, 0, 0);

                const pixels = context.getImageData(
                    0, 0, canvas.width, canvas.height
                ).data;

                let binary = "";

                for (let i = 0; i < pixels.length; i += 8192) {
                    binary += String.fromCharCode(
                        ...pixels.subarray(i, i + 8192)
                    );
                }

                return {
                    width: canvas.width,
                    height: canvas.height,
                    pixels: globalThis.btoa(binary)
                };
            } finally {
                image.removeAttribute("src");
                globalThis.URL.revokeObjectURL(url);

                canvas.width = 0;
                canvas.height = 0;
            }
        }

        return {
            size: qr.size,
            pngName: png.filename,
            svgName: svg.filename,
            pngType: png.blob.type,
            svgType: svg.blob.type,
            pngSignature: Array.from(
                new Uint8Array(
                    await png.blob.slice(0, 8).arrayBuffer()
                )
            ),
            svgText: await svg.blob.text(),
            repeatedSvg: await generator.createSvg(qr).blob.text(),
            png: await raster(png.blob),
            svg: await raster(svg.blob),
            repeatedPng: await raster(
                (await generator.createPng(qr)).blob
            )
        };
    }, mode);
}

function assertRaster(raster, size, payload) {
    const dimension = (size + 8) * 8;

    expect(raster.width).toBe(dimension);
    expect(raster.height).toBe(dimension);

    const pixels = new Uint8ClampedArray(
        Buffer.from(raster.pixels, "base64")
    );

    expect(pixels.length).toBe(dimension * dimension * 4);

    const quiet = 32;

    for (let y = 0; y < dimension; y++) {
        for (let x = 0; x < dimension; x++) {
            const offset = (y * dimension + x) * 4;
            const color = pixels[offset];

            if (
                color !== 0 && color !== 255 ||
                pixels[offset + 1] !== color ||
                pixels[offset + 2] !== color ||
                pixels[offset + 3] !== 255
            ) {
                throw new Error("Non-binary or transparent QR pixel.");
            }

            if (
                x < quiet || y < quiet ||
                x >= dimension - quiet ||
                y >= dimension - quiet
            ) {
                if (color !== 255) {
                    throw new Error("QR quiet zone compromised.");
                }
            }
        }
    }

    const decoded = jsQR(
        pixels,
        dimension,
        dimension,
        { inversionAttempts: "dontInvert" }
    );

    expect(decoded).not.toBeNull();
    expect(decoded.data).toBe(payload);

    expect(Buffer.from(decoded.binaryData)).toEqual(
        Buffer.from(payload, "utf8")
    );
}

function assertArtifacts(result, mode, expected) {
    expect(result.pngName).toBe(`4o11o-${mode}-qr.png`);
    expect(result.svgName).toBe(`4o11o-${mode}-qr.svg`);

    expect(result.pngType).toBe("image/png");
    expect(result.svgType).toBe("image/svg+xml");

    expect(result.pngSignature).toEqual(
        [137, 80, 78, 71, 13, 10, 26, 10]
    );

    const modules = result.size + 8;
    const pixels = modules * 8;

    const opening =
        `<svg xmlns="http://www.w3.org/2000/svg" ` +
        `width="${pixels}" height="${pixels}" ` +
        `viewBox="0 0 ${modules} ${modules}" ` +
        `shape-rendering="crispEdges">` +
        `<rect width="${modules}" height="${modules}" fill="#FFFFFF"/>` +
        `<path fill="#000000" d="`;

    const closing = '"/></svg>';

    expect(result.svgText.startsWith(opening)).toBe(true);
    expect(result.svgText.endsWith(closing)).toBe(true);

    const path = result.svgText.slice(
        opening.length,
        -closing.length
    );

    expect(path).toMatch(/^(?:M\d+ \d+h1v1h-1z)+$/);

    expect(result.svgText).toBe(result.repeatedSvg);
    expect(result.png.pixels).toBe(result.repeatedPng.pixels);
    expect(result.png.pixels).toBe(result.svg.pixels);

    assertRaster(result.png, result.size, expected);
    assertRaster(result.svg, result.size, expected);
}

test("Actual contact PNG and SVG independently decode exact Unicode payloads", async ({ page }) => {
    const requests = await openFixture(page);

    await select(page, {
        displayName: "Jos\u00E9 Morgan",
        email: "alex@example.com"
    });

    const expected = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:Jos\u00E9 Morgan",
        "N:;;;;",
        "EMAIL:alex@example.com",
        "END:VCARD",
        ""
    ].join("\r\n");

    const result = await renderArtifacts(page, "contact");

    assertArtifacts(result, "contact", expected);

    expect(requests).toEqual([]);
});

test("Actual website PNG and SVG contain only the selected URL", async ({ page }) => {
    const requests = await openFixture(page);

    await select(page, {
        displayName: "Synthetic Contact",
        email: "private@example.com",
        links: [{
            label: "Website",
            url: "https://example.com/a;b,c?x=1&y=2"
        }]
    });

    const result = await renderArtifacts(page, "website");

    assertArtifacts(
        result,
        "website",
        "https://example.com/a;b,c?x=1&y=2"
    );

    expect(requests).toEqual([]);
});

test("Actual VCF artifact preserves exact UTF-8 bytes and CRLF", async ({ page }) => {
    const requests = await openFixture(page);

    await select(page, {
        displayName: "Jos\u00E9 Morgan",
        biography: "First line\nSecond line"
    });

    const result = await page.evaluate(async () => {
        const artifact =
            globalThis.FollowArtifactGenerator.createVcf();

        return {
            filename: artifact.filename,
            type: artifact.blob.type,
            bytes: Array.from(
                new Uint8Array(await artifact.blob.arrayBuffer())
            )
        };
    });

    const expected = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:Jos\u00E9 Morgan",
        "N:;;;;",
        "NOTE:First line\\nSecond line",
        "END:VCARD",
        ""
    ].join("\r\n");

    expect(result.filename).toBe("4o11o-contact.vcf");
    expect(result.type).toBe("text/vcard;charset=utf-8");

    expect(Buffer.from(result.bytes)).toEqual(
        Buffer.from(expected, "utf8")
    );

    expect(requests).toEqual([]);
});

test("Artifact generation rejects malformed matrices and missing selections", async ({ page }) => {
    const requests = await openFixture(page);

    await select(page, {
        displayName: "Alex Morgan"
    });

    const rejected = await page.evaluate(async () => {
        const generator = globalThis.FollowArtifactGenerator;
        const qr = globalThis.FollowQrEncoder.encodeContact();

        const malformed = [
            null,
            { ...qr, mode: "unexpected" },
            { ...qr, version: 41 },
            { ...qr, quietZone: 3 },
            { ...qr, size: 999 },
            { ...qr, matrix: [] },
            {
                ...qr,
                matrix: qr.matrix.map((row, index) =>
                    index === 0
                        ? row.map(() => "<script>")
                        : row
                )
            }
        ];

        let failures = 0;

        for (const candidate of malformed) {
            for (const format of ["createSvg", "createPng"]) {
                try {
                    await generator[format](candidate);
                } catch (error) {
                    if (!(error instanceof TypeError)) {
                        throw error;
                    }

                    failures++;
                }
            }
        }

        globalThis.FollowDisclosure = {
            getSelectedContact() {
                return null;
            }
        };

        try {
            generator.createVcf();
        } catch (error) {
            if (!(error instanceof TypeError)) {
                throw error;
            }

            failures++;
        }

        return failures;
    });

    expect(rejected).toBe(15);
    expect(requests).toEqual([]);
});
