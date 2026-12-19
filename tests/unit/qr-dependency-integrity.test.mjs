import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

function readProjectFile(path) {
    return readFileSync(
        new URL(`../../${path}`, import.meta.url)
    );
}

function sha256(path) {
    return createHash("sha256")
        .update(readProjectFile(path))
        .digest("hex");
}

test("Vendored Nayuki encoder retains verified artifact integrity", () => {
    const path = "assets/vendor/qrcodegen-v1.8.0-es6.js";

    assert.equal(
        sha256(path),
        "6a1116192ed1dd67fa1bf31e77f5817103d71c23bbac24c382e698b7668bdd01"
    );

    const source = readProjectFile(path).toString("utf8");

    assert.ok(source.includes("Project Nayuki"));
    assert.ok(source.includes("Permission is hereby granted"));
});

test("Independent jsQR decoder retains verified test-only integrity", () => {
    assert.equal(
        sha256("node_modules/jsqr/dist/jsQR.js"),
        "bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859"
    );

    assert.equal(
        sha256("node_modules/jsqr/LICENSE"),
        "c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08"
    );

    assert.equal(
        sha256("docs/third-party/jsqr-1.4.0-LICENSE.txt"),
        "c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08"
    );

    const pkg = JSON.parse(
        readProjectFile("package.json").toString("utf8")
    );

    const lock = JSON.parse(
        readProjectFile("package-lock.json").toString("utf8")
    );

    const entry = lock.packages["node_modules/jsqr"];

    assert.equal(pkg.devDependencies.jsqr, "1.4.0");
    assert.equal(entry.dev, true);
    assert.equal(entry.version, "1.4.0");
    assert.equal(entry.integrity, "sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==");
    assert.deepEqual(entry.dependencies || {}, {});
    assert.deepEqual(entry.optionalDependencies || {}, {});
    assert.deepEqual(entry.peerDependencies || {}, {});
    assert.notEqual(entry.hasInstallScript, true);
});
