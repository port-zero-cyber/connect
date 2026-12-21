(function () {
    "use strict";

    const controller = window.FollowArtifactController;
    const disclosure = window.FollowDisclosure;
    const encoder = window.FollowQrEncoder;

    const panel = document.querySelector(".editor-panel");
    const mode = document.getElementById("artifact-mode");
    const website = document.getElementById("artifact-website");
    const websiteRow = document.getElementById("artifact-website-row");
    const landing = document.getElementById("artifact-landing-url");
    const landingRow = document.getElementById("artifact-landing-row");
    const reviewButton = document.getElementById("artifact-review-button");
    const reviewPanel = document.getElementById("artifact-review");
    const included = document.getElementById("artifact-included");
    const excluded = document.getElementById("artifact-excluded");
    const capacity = document.getElementById("artifact-capacity");
    const reviewNote = document.getElementById("artifact-review-note");
    const reviewMessages = Object.freeze({
        html: "The HTML landing page includes selected content, images and the chosen card appearance. Its contents are readable and unencrypted.",
        landing: "The landing-page QR contains only the reviewed published HTTPS address, not your HTML page, photographs or contact details.",
        contact: "The contact QR includes reviewed contact details, not visual themes. Anyone who scans it can read those details.",
        website: "The website QR includes only the selected website address, not contact details or visual themes.",
        vcf: "The VCF file contains reviewed contact details without visual themes. Its contents are readable and unencrypted."
    });
    const acknowledgment = document.getElementById("artifact-acknowledge");
    const generateButton = document.getElementById("artifact-generate");
    const status = document.getElementById("artifact-status");
    const output = document.getElementById("artifact-output");
    const preview = document.getElementById("artifact-qr-preview");

    const downloads = Object.freeze({
        png: document.getElementById("download-png"),
        svg: document.getElementById("download-svg"),
        vcf: document.getElementById("download-vcf"),
        html: document.getElementById("download-html")
    });

    let displayedReview = null;
    let linkKey = null;
    let suspended = false;

    function clearOutput() {
        preview.removeAttribute("src");
        preview.hidden = true;
        output.hidden = true;

        for (const button of Object.values(downloads)) {
            button.disabled = true;
            button.hidden = true;
        }
    }

    function clearReview() {
        displayedReview = null;
        acknowledgment.checked = false;
        acknowledgment.disabled = true;

        included.replaceChildren();
        excluded.replaceChildren();

        capacity.textContent = "";
        reviewPanel.hidden = true;
        generateButton.disabled = true;
    }

    function syncWebsites(selection) {
        const links = selection?.links || [];
        const key = JSON.stringify(links);

        if (key !== linkKey) {
            linkKey = key;

            const placeholder = document.createElement("option");

            placeholder.value = "";
            placeholder.textContent = "Select a shared website";

            website.replaceChildren(placeholder);

            for (const [index, link] of links.entries()) {
                const option = document.createElement("option");

                option.value = String(index);
                option.textContent = `${link.label}: ${link.url}`;

                website.append(option);
            }

            website.value = "";
        }

        websiteRow.hidden = mode.value !== "website";
        website.disabled = websiteRow.hidden || links.length === 0;
    }

    function landingIsValid() {
        try {
            return Boolean(encoder.normalizeLandingUrl(landing.value));
        } catch {
            return false;
        }
    }

    function renderReview(review) {
        clearReview();

        if (!review) {
            return;
        }

        displayedReview = review;

        for (const item of review.included) {
            const term = document.createElement("dt");
            const value = document.createElement("dd");

            term.textContent = item.label;
            value.textContent = item.value;

            included.append(term, value);
        }

        const omissions = review.excluded.length > 0
            ? review.excluded
            : ["None of the selected contact fields."];

        for (const omission of omissions) {
            const item = document.createElement("li");

            item.textContent = omission;

            excluded.append(item);
        }

        if (review.maximumBytes === null) {
            capacity.textContent =
                `${review.byteLength} UTF-8 bytes. ` +
                (review.mode === "html"
                    ? "HTML is not limited by QR capacity."
                    : "VCF is not limited by QR capacity.");
        } else {
            capacity.textContent =
                `${review.byteLength} of ${review.maximumBytes} ` +
                "supported UTF-8 bytes.";

            if (!review.withinCapacity) {
                capacity.textContent +=
                    " QR capacity exceeded. Reduce sharing selections " +
                    "or choose a contact file (VCF).";
            }
        }

        reviewPanel.hidden = false;
    }

    function refresh() {
        if (suspended) {
            return;
        }

        reviewNote.textContent = reviewMessages[mode.value] || "";
        const selection = disclosure.getSelectedContact();

        syncWebsites(selection);
        landingRow.hidden = mode.value !== "landing";
        landing.disabled = landingRow.hidden;

        const state = controller.getState();

        if (state.review !== displayedReview) {
            renderReview(state.review);
        }

        reviewButton.disabled = mode.value === "landing"
            ? !landingIsValid()
            : !selection || (mode.value === "website" && website.value === "");

        generateButton.textContent = mode.value === "vcf"
            ? "Create contact file"
            : mode.value === "html"
                ? "Prepare landing page"
                : "Generate QR code";

        const canAuthorize =
            state.phase === "review-required" &&
            Boolean(state.review?.withinCapacity);

        acknowledgment.disabled = !canAuthorize;

        generateButton.disabled =
            !canAuthorize ||
            !acknowledgment.checked ||
            state.busy;

        if (state.phase === "ready") {
            for (const [format, button] of Object.entries(downloads)) {
                const artifact = controller.getReadyArtifact(format);

                button.disabled = !artifact;
                button.hidden = !artifact;
            }

            const png = controller.getReadyArtifact("png");

            if (png) {
                if (preview.getAttribute("src") !== png.url) {
                    preview.src = png.url;
                }

                preview.hidden = false;
            } else {
                preview.removeAttribute("src");
                preview.hidden = true;
            }

            output.hidden = false;
            status.textContent = "Reviewed artifact ready for download.";

            return;
        }

        clearOutput();

        if (state.phase === "failed") {
            status.textContent =
                "Artifact generation failed. Review the information and retry.";
        } else if (state.busy) {
            status.textContent = "Processing artifact locally.";
        } else if (mode.value === "landing") {
            status.textContent = landingIsValid()
                ? "Review the published-page URL before generating its QR."
                : "Enter your published HTTPS page URL. Nothing is uploaded or checked online.";
        } else if (!selection) {
            status.textContent =
                "Select valid contact information before creating an artifact.";
        } else if (state.review && !state.review.withinCapacity) {
            status.textContent =
                "QR capacity exceeded. No information has been truncated.";
        } else if (state.review) {
            status.textContent =
                "Review the included and excluded information.";
        } else {
            status.textContent =
                "Review the current information before generating an artifact.";
        }
    }

    function changeMode() {
        controller.invalidate();
        website.value = "";
        refresh();
    }

    mode.addEventListener("change", changeMode);

    website.addEventListener("change", () => {
        controller.invalidate();
        refresh();
    });

    landing.addEventListener("input", () => {
        controller.setLandingUrl(landing.value);
        refresh();
    });

    reviewButton.addEventListener("click", () => {
        try {
            const index = mode.value === "website"
                ? Number(website.value)
                : null;

            controller.review(mode.value, index);
            refresh();
        } catch {
            refresh();
            status.textContent =
                "Review unavailable. Check the sharing selections.";
        }
    });

    acknowledgment.addEventListener("change", refresh);

    generateButton.addEventListener("click", async () => {
        try {
            controller.authorize(
                displayedReview,
                acknowledgment.checked
            );

            const generation = controller.generate();

            refresh();

            await generation;
        } catch {
            if (!suspended) {
                status.textContent =
                    "Artifact generation unavailable. Review and retry.";
            }
        } finally {
            refresh();
        }
    });

    for (const [format, button] of Object.entries(downloads)) {
        button.addEventListener("click", () => {
            const artifact = controller.getReadyArtifact(format);

            if (!artifact || suspended) {
                refresh();
                return;
            }

            const anchor = document.createElement("a");

            anchor.href = artifact.url;
            anchor.download = artifact.filename;

            document.body.append(anchor);

            try {
                anchor.click();
            } finally {
                anchor.remove();
            }
        });
    }

    panel.addEventListener("follow:artifact-source-change", refresh);

    document.getElementById("card-theme")
        .addEventListener("change", refresh);

    document.getElementById("card-accent")
        .addEventListener("input", refresh);

    function reset() {
        controller.reset();
        mode.value = "html";
        website.value = "";
        landing.value = "";
        linkKey = null;

        clearReview();
        clearOutput();
        refresh();
    }

    window.addEventListener("pagehide", () => {
        suspended = true;
        controller.reset();

        clearReview();
        clearOutput();

        website.replaceChildren();
        landing.value = "";
        linkKey = null;

        reviewButton.disabled = true;
        status.textContent = "";
    });

    window.addEventListener("pageshow", () => {
        if (suspended) {
            suspended = false;
            reset();
        }
    });

    Object.defineProperty(window, "FollowArtifactView", {
        value: Object.freeze({ reset })
    });

    refresh();
})();
