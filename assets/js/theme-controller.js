(function () {
    "use strict";

    const presets = Object.freeze([
        "default",
        "professional-light",
        "professional-dark",
        "monochrome"
    ]);

    const builderControl = document.getElementById("builder-theme");
    const cardControl = document.getElementById("card-theme");
    const status = document.getElementById("theme-status");

    const cardTargets = [
        document.getElementById("contact-preview"),
        document.getElementById("sharing-preview")
    ];

    const scopes = {
        builder: {
            targets: [document.body],
            input: document.getElementById("builder-accent"),
            error: document.getElementById("builder-accent-error"),
            accent: ""
        },
        card: {
            targets: cardTargets,
            input: document.getElementById("card-accent"),
            error: document.getElementById("card-accent-error"),
            accent: ""
        }
    };

    let builderTheme = "default";
    let cardTheme = "default";

    function isHex(value) {
        return typeof value === "string" &&
            value.length === 7 &&
            /^#[0-9a-f]{6}$/i.test(value);
    }

    function luminance(color) {
        const channels = [1, 3, 5].map(offset => {
            const value = Number.parseInt(
                color.slice(offset, offset + 2),
                16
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
        if (!isHex(first) || !isHex(second)) {
            throw new TypeError("Invalid hexadecimal color.");
        }

        const a = luminance(first);
        const b = luminance(second);

        return (Math.max(a, b) + 0.05) /
            (Math.min(a, b) + 0.05);
    }

    function setAccentError(scope, message) {
        scope.input.setAttribute(
            "aria-invalid",
            String(Boolean(message))
        );

        scope.error.textContent = message;
    }

    function clearAccent(scope) {
        scope.accent = "";
        scope.input.value = "";

        for (const target of scope.targets) {
            target.style.removeProperty("--accent-color");
            target.style.removeProperty("--accent-hover-color");
            target.style.removeProperty("--accent-text-color");
        }

        setAccentError(scope, "");
    }

    function updateAccent(scope) {
        const value = scope.input.value;

        if (!value) {
            clearAccent(scope);
            return;
        }

        if (!isHex(value)) {
            setAccentError(
                scope,
                "Use #RRGGBB. The last valid accent remains applied."
            );

            return;
        }

        const accent = value.toUpperCase();
        const style = window.getComputedStyle(scope.targets[0]);

        const backgrounds = [
            style.getPropertyValue("--bg-color").trim(),
            style.getPropertyValue("--surface-color").trim()
        ];

        if (backgrounds.some(color => contrast(accent, color) < 4.5)) {
            setAccentError(
                scope,
                "Insufficient contrast. The last valid accent remains applied."
            );

            return;
        }

        const foreground = contrast(accent, "#000000") >=
            contrast(accent, "#FFFFFF")
            ? "#000000"
            : "#FFFFFF";

        if (contrast(accent, foreground) < 4.5) {
            setAccentError(scope, "Insufficient button text contrast.");
            return;
        }

        for (const target of scope.targets) {
            target.style.setProperty("--accent-color", accent);
            target.style.setProperty("--accent-hover-color", accent);
            target.style.setProperty("--accent-text-color", foreground);
        }

        scope.accent = accent;
        setAccentError(scope, "");
    }

    function applyThemes(builder, card) {
        if (!presets.includes(builder) || !presets.includes(card)) {
            builderControl.value = builderTheme;
            cardControl.value = cardTheme;

            status.textContent = "Unsupported theme selection rejected.";
            return false;
        }

        if (builder !== builderTheme) {
            clearAccent(scopes.builder);
        }

        if (card !== cardTheme) {
            clearAccent(scopes.card);
        }

        builderTheme = builder;
        cardTheme = card;

        document.body.dataset.theme = builderTheme;

        for (const target of cardTargets) {
            target.dataset.theme = cardTheme;
        }

        builderControl.value = builderTheme;
        cardControl.value = cardTheme;

        status.textContent = "Themes applied locally.";

        return true;
    }

    function updateThemes() {
        applyThemes(
            builderControl.value,
            cardControl.value
        );
    }

    builderControl.addEventListener("change", updateThemes);
    cardControl.addEventListener("change", updateThemes);

    for (const scope of Object.values(scopes)) {
        scope.input.addEventListener("input", () => {
            updateAccent(scope);
        });

        clearAccent(scope);
    }

    function prepareProfileRestore(preferences) {
        const oldBuilder = builderTheme;
        const oldCard = cardTheme;
        const oldStatus = status.textContent;
        const previous = Object.values(scopes).map(scope => ({
            accent: scope.accent,
            input: scope.input.value,
            invalid: scope.input.getAttribute("aria-invalid"),
            error: scope.error.textContent,
            styles: scope.targets.map(target => target.getAttribute("style"))
        }));

        function apply() {
            if (!applyThemes(preferences.builderTheme, preferences.cardTheme)) {
                throw new Error("Profile theme restoration rejected.");
            }

            scopes.builder.input.value = preferences.builderAccent;
            scopes.card.input.value = preferences.cardAccent;

            updateAccent(scopes.builder);
            updateAccent(scopes.card);

            if (scopes.builder.accent !== preferences.builderAccent ||
                scopes.card.accent !== preferences.cardAccent ||
                scopes.builder.error.textContent || scopes.card.error.textContent) {
                throw new Error("Profile accent restoration rejected.");
            }
        }

        function rollback() {
            builderTheme = oldBuilder;
            cardTheme = oldCard;
            builderControl.value = oldBuilder;
            cardControl.value = oldCard;
            document.body.dataset.theme = oldBuilder;

            for (const target of cardTargets) {
                target.dataset.theme = oldCard;
            }

            Object.values(scopes).forEach((scope, index) => {
                const state = previous[index];
                scope.accent = state.accent;
                scope.input.value = state.input;
                scope.error.textContent = state.error;

                if (state.invalid === null) {
                    scope.input.removeAttribute("aria-invalid");
                } else {
                    scope.input.setAttribute("aria-invalid", state.invalid);
                }

                scope.targets.forEach((target, position) => {
                    const style = state.styles[position];

                    if (style === null) {
                        target.removeAttribute("style");
                    } else {
                        target.setAttribute("style", style);
                    }
                });
            });

            status.textContent = oldStatus;
        }

        return Object.freeze({ apply, rollback });
    }

    Object.defineProperty(window, "FollowThemeController", {
        value: Object.freeze({
            prepareProfileRestore,
            getThemes() {
                return Object.freeze({
                    builderTheme,
                    cardTheme
                });
            },

            getPreferences() {
                return Object.freeze({
                    builderTheme,
                    cardTheme,
                    builderAccent: scopes.builder.accent,
                    cardAccent: scopes.card.accent
                });
            },

            contrast,

            reset() {
                clearAccent(scopes.builder);
                clearAccent(scopes.card);

                applyThemes("default", "default");
            }
        })
    });

    applyThemes("default", "default");
})();
