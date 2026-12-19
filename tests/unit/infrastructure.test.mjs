import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ESLint } from "eslint";

function readProjectFile(path) {
    return readFileSync(
        new URL(`../../${path}`, import.meta.url),
        "utf8"
    );
}

const pkg = JSON.parse(readProjectFile("package.json"));
const lock = JSON.parse(readProjectFile("package-lock.json"));

const approvedDependencies = {
    "eslint": "10.17.0",
    "@eslint/js": "10.0.1",
    "@playwright/test": "1.66.1",
    "jsqr": "1.4.0"
};

const approvedIntegrity = {
    "eslint": "sha512-R1P81bAAOJ6qFbOHejCVcrTNSYJkXGLeCbl5Uv6nCUmJwZ5VhCMp/69aFerVxFLe2hfD14vudMFsI9JeLmoMgQ==",
    "@eslint/js": "sha512-zeR9k5pd4gxjZ0abRoIaxdc7I3nDktoXZk2qOv9gCNWx3mVwEn32VRhyLaRsDiJjTs0xq/T8mfPtyuXu7GWBcA==",
    "@playwright/test": "sha512-JDVkFvGJAOGyod8pCw6ts/Xz/IWaL0zo9VFLMRwZhrHocq2jEohmLJo1urZBTISHj2OGodaJX9y+O5Jpi85TgA==",
    "jsqr": "sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A=="
};

test("Approved development dependency boundary", () => {
    assert.equal(pkg.name, "4o11o");
    assert.equal(pkg.private, true);
    assert.equal(pkg.license, "MIT");
    assert.deepEqual(
        Object.hasOwn(pkg, "dependencies") ? pkg.dependencies : {},
        {}
    );
    assert.deepEqual(
        pkg.devDependencies,
        approvedDependencies
    );
});

test("Lockfile versions, registry and integrity", () => {
    assert.deepEqual(
        lock.packages[""].devDependencies,
        approvedDependencies
    );

    for (const [name, version] of Object.entries(approvedDependencies)) {
        const entry = lock.packages[`node_modules/${name}`];

        assert.equal(entry.version, version);
        assert.equal(entry.integrity, approvedIntegrity[name]);
    }

    for (const [path, entry] of Object.entries(lock.packages)) {
        if (!path) continue;

        assert.equal(entry.dev, true, path);

        assert.equal(
            new URL(entry.resolved).origin,
            "https://registry.npmjs.org",
            path
        );

        assert.match(entry.integrity, /^sha512-/);
    }
});

test("Mandatory npm installation safeguards", () => {
    const settings = readProjectFile(".npmrc")
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    for (const required of [
        "engine-strict=true",
        "save-exact=true",
        "ignore-scripts=true"
    ]) {
        assert.ok(settings.includes(required), required);
    }
});

const lintCases = [
    {
        name: "Safe DOM construction is accepted",
        source: 'const element = document.createElement("span"); element.textContent = "Example";',
        expected: null
    },
    {
        name: "Dynamic evaluation is rejected",
        source: 'eval("1 + 1");',
        expected: "no-eval"
    },
    {
        name: "Dynamic function construction is rejected",
        source: 'new Function("return 1");',
        expected: "no-new-func"
    },
    {
        name: "Undefined identifiers are rejected",
        source: 'unknownIdentifier();',
        expected: "no-undef"
    },
    {
        name: "Implicit equality coercion is rejected",
        source: 'console.log(1 == "1");',
        expected: "eqeqeq"
    }
];

for (const scenario of lintCases) {
    test(scenario.name, async () => {
        const eslint = new ESLint();

        const [result] = await eslint.lintText(
            scenario.source,
            {
                filePath: "assets/js/synthetic-lint-probe.js"
            }
        );

        if (scenario.expected === null) {
            assert.equal(result.errorCount, 0);
            assert.equal(result.warningCount, 0);
        } else {
            assert.ok(
                result.messages.some(
                    message =>
                        message.ruleId === scenario.expected &&
                        message.severity === 2
                ),
                scenario.name
            );
        }
    });
}
