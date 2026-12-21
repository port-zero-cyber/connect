(function () {
    "use strict";

    // Explicit navigation only: selecting an output mode invalidates any old
    // grant. The guide never checks sharing boxes, approves, uploads or generates.
    const destinations = Object.freeze({
        name: Object.freeze({ id: "displayName", details: "personal-identity" }),
        contact: Object.freeze({ id: "email", details: "contact-details" }),
        sharing: Object.freeze({ id: "sharing-preferences", details: "sharing-preferences" }),
        preview: Object.freeze({ id: "sharing-preview-title" }),
        export: Object.freeze({ id: "artifact-mode", mode: "html" }),
        publish: Object.freeze({ id: "publish-title" }),
        qr: Object.freeze({ id: "artifact-landing-url", mode: "landing" })
    });

    const nav = document.getElementById("quick-start");

    nav.addEventListener("click", event => {
        const link = event.target.closest("a[data-start-target]");

        if (!link || !nav.contains(link)) {
            return;
        }

        const target = destinations[link.dataset.startTarget];

        if (!target) {
            return;
        }

        const element = document.getElementById(target.id);
        const section = target.details
            ? document.getElementById(target.details) : null;
        const artifactMode = target.mode
            ? document.getElementById("artifact-mode") : null;

        if (!element || (target.details && !section) ||
            (target.mode && (!artifactMode ||
                ![...artifactMode.options].some(option => option.value === target.mode)))) {
            return;
        }

        event.preventDefault();

        if (section) {
            section.open = true;
        }

        if (artifactMode && artifactMode.value !== target.mode) {
            artifactMode.value = target.mode;
            artifactMode.dispatchEvent(
                new window.Event("change", { bubbles: true })
            );
        }

        const focusTarget = section?.id === "sharing-preferences"
            ? section.querySelector("summary") : element;

        focusTarget.focus({ preventScroll: true });
        focusTarget.scrollIntoView({ block: "start" });
    });
})();
