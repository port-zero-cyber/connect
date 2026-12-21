(function () {
    "use strict";

    const panel = document.querySelector(".editor-panel");
    const control = document.getElementById("attribution-enabled");

    function changed() {
        // Canonical preview + artifact-source listeners perform the same
        // exact-review invalidation as other presentation selections.
        panel.dispatchEvent(new Event("follow:contact-change"));
    }

    function isEnabled() {
        return control.checked;
    }

    function prepareProfileRestore(value) {
        if (!value || typeof value.enabled !== "boolean") {
            throw new TypeError("Invalid attribution preference.");
        }

        const previous = control.checked;

        return Object.freeze({
            apply() {
                // Profile transaction publishes its event after all components
                // commit. Do not invalidate existing authorization early.
                control.checked = value.enabled;
            },
            rollback() {
                control.checked = previous;
            }
        });
    }

    function reset() {
        control.checked = true;
        changed();
    }

    control.addEventListener("change", changed);

    Object.defineProperty(window, "FollowAttribution", {
        value: Object.freeze({ isEnabled, prepareProfileRestore, reset })
    });
})();
