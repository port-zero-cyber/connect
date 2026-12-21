(function () {
    "use strict";

    const controller = window.FollowArtifactController;
    const panel = document.querySelector(".editor-panel");
    const mode = document.getElementById("artifact-mode");
    const output = document.getElementById("artifact-output");
    const preview = document.getElementById("artifact-qr-preview");
    const launch = document.getElementById("conference-open");
    const dialog = document.getElementById("conference-dialog");
    const stage = document.getElementById("conference-stage");
    const closeButton = document.getElementById("conference-close");
    const qrImage = document.getElementById("conference-qr");
    const heading = document.getElementById("conference-heading");
    const status = document.getElementById("conference-status");

    let presentedURL = null;
    let requestSequence = 0;
    let nativeActive = false;
    let suspended = false;

    function readyQR() {
        const state = controller.getState();

        if (state.phase !== "ready" || state.busy ||
            !["contact", "website", "landing"].includes(state.review?.mode) ||
            state.review.mode !== mode.value) {
            return null;
        }

        const artifact = controller.getReadyArtifact("png");

        if (!artifact || typeof artifact.url !== "string" ||
            !artifact.url.startsWith("blob:") ||
            artifact.filename !== `4o11o-${state.review.mode}-qr.png`) {
            return null;
        }

        return Object.freeze({
            url: artifact.url,
            mode: state.review.mode
        });
    }

    function closePresentation(restoreFocus = true) {
        const wasOpen = dialog.open;
        const exitingFullscreen = document.fullscreenElement === stage;

        requestSequence++;
        nativeActive = false;
        presentedURL = null;

        if (wasOpen) {
            dialog.close();
        }

        qrImage.removeAttribute("src");
        status.textContent = "";

        if (exitingFullscreen && document.exitFullscreen) {
            Promise.resolve(document.exitFullscreen()).catch(() => {
                // The modal has already closed; no active presentation remains.
            });
        }

        if (wasOpen && restoreFocus && !suspended) {
            const target = !launch.disabled ? launch : mode;
            target.focus();
        }

        refresh();
    }

    function refresh() {
        const ready = suspended ? null : readyQR();

        launch.disabled = !ready;

        if (dialog.open && (!ready || ready.url !== presentedURL)) {
            closePresentation();
        }
    }

    launch.addEventListener("click", () => {
        const ready = suspended ? null : readyQR();

        if (!ready || dialog.open) {
            refresh();
            return;
        }

        const sequence = ++requestSequence;
        nativeActive = false;
        presentedURL = ready.url;
        heading.textContent = ready.mode === "website"
            ? "Website QR code"
            : "Contact QR code";
        qrImage.alt = ready.mode === "website"
            ? "Reviewed website QR code ready to scan"
            : "Reviewed contact QR code ready to scan";
        qrImage.src = ready.url;
        status.textContent = "Expanded conference view.";

        try {
            dialog.showModal();
            closeButton.focus();

            if (typeof stage.requestFullscreen === "function") {
                Promise.resolve(stage.requestFullscreen({
                    navigationUI: "hide"
                })).catch(() => {
                    if (sequence === requestSequence && dialog.open) {
                        status.textContent =
                            "Expanded view. Browser fullscreen is unavailable.";
                    }
                });
            }
        } catch {
            closePresentation();
            status.textContent = "Conference view is unavailable.";
        }
    });

    dialog.addEventListener("keydown", event => {
        if (event.key === "Tab" && dialog.open) {
            event.preventDefault();
            closeButton.focus();
        }
    });

    closeButton.addEventListener("click", () => closePresentation());

    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        closePresentation();
    });

    dialog.addEventListener("close", () => {
        if (presentedURL !== null) {
            closePresentation();
        }
    });

    document.addEventListener("fullscreenchange", () => {
        if (document.fullscreenElement === stage) {
            nativeActive = true;
        } else if (nativeActive) {
            nativeActive = false;
            closePresentation();
        }
    });

    // Observe the accepted artifact view's ready/invalidated projection.
    // The conference view never generates QR data or owns a Blob URL.
    const observer = new window.MutationObserver(refresh);

    observer.observe(output, {
        attributes: true,
        attributeFilter: ["hidden"]
    });
    observer.observe(preview, {
        attributes: true,
        attributeFilter: ["src", "hidden"]
    });

    panel.addEventListener("follow:artifact-source-change", refresh);
    mode.addEventListener("change", refresh);
    document.getElementById("artifact-website").addEventListener("change", refresh);

    window.addEventListener("pagehide", () => {
        suspended = true;
        closePresentation(false);
    });

    window.addEventListener("pageshow", () => {
        suspended = false;
        refresh();
    });

    Object.defineProperty(window, "FollowConferenceView", {
        value: Object.freeze({
            refresh,
            close: closePresentation,
            getState() {
                return Object.freeze({
                    open: dialog.open,
                    nativeFullscreen: document.fullscreenElement === stage,
                    sourceURL: presentedURL
                });
            }
        })
    });

    refresh();
})();
