import js from "@eslint/js";

export default [
    {
        ignores: [
            "node_modules/**",
            "dist/**",
            "coverage/**",
            "playwright-report/**",
            "test-results/**",
            "assets/vendor/**",
            "local-data/**",
            "local-exports/**"
        ]
    },
    js.configs.recommended,
    {
        files: ["**/*.{js,mjs,cjs}"],
        rules: {
            "no-var": "error",
            "prefer-const": "error",
            "eqeqeq": ["error", "always"],
            "no-eval": "error",
            "no-implied-eval": "error",
            "no-new-func": "error",
            "no-script-url": "error"
        }
    },
    {
        files: ["assets/js/**/*.js"],
        languageOptions: {
            sourceType: "script",
            globals: {
                window: "readonly",
                document: "readonly",
                navigator: "readonly",
                console: "readonly",
                URL: "readonly",
                Blob: "readonly",
                File: "readonly",
                FileReader: "readonly",
                Image: "readonly",
                TextEncoder: "readonly",
                TextDecoder: "readonly",
                HTMLElement: "readonly",
                Event: "readonly",
                setTimeout: "readonly",
                clearTimeout: "readonly"
            }
        }
    },
    {
        files: [
            "*.config.mjs",
            "tests/**/*.{js,mjs,cjs}",
            "scripts/**/*.{js,mjs,cjs}"
        ],
        languageOptions: {
            globals: {
                process: "readonly",
                console: "readonly",
                Buffer: "readonly",
                URL: "readonly",
                setTimeout: "readonly",
                clearTimeout: "readonly"
            }
        }
    }
];
