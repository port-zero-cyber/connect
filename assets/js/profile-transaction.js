(function () {
    "use strict";

    const codec = window.FollowProfileCodec;
    const editor = window.FollowContactEditor;
    const disclosure = window.FollowDisclosure;
    const images = window.FollowContactImages;
    const themes = window.FollowThemeController;
    const attribution = window.FollowAttribution;
    const panel = document.querySelector(".editor-panel");

    let pending = null;
    let candidate = null;
    let committing = false;
    let phase = "idle";

    function cancel() {
        pending?.abort();
        pending = null;
        candidate = null;
        phase = "idle";
    }

    function captureProfile() {
        const contact = editor.getValidatedContact();

        if (!contact) {
            throw new Error("A valid contact draft is required.");
        }

        const sharing = disclosure.getProfilePreferences();
        const imageState = images.getProfileState();

        return codec.normalizeProfile({
            format: codec.limits.format,
            version: codec.limits.version,
            contact,
            sharing: {
                fields: sharing.fields,
                links: sharing.links,
                images: imageState.selected
            },
            images: imageState.images,
            themes: themes.getPreferences(),
            attribution: { enabled: attribution.isEnabled() }
        });
    }

    async function prepare(file) {
        cancel();

        if (!(file instanceof File) ||
            !/\.json$/i.test(file.name) ||
            !["", "application/json", "text/plain"].includes(file.type) ||
            file.size < 1 || file.size > codec.limits.maximumFileBytes) {
            throw new Error("Choose a JSON profile up to 5 MiB.");
        }

        const controller = new window.AbortController();
        pending = controller;
        phase = "preparing";

        function current() {
            return pending === controller && !controller.signal.aborted;
        }

        try {
            const bytes = new Uint8Array(await file.arrayBuffer());

            if (!current()) {
                return null;
            }

            const parsed = codec.parseProfile(bytes);
            const prepared = await images.prepareProfileImages(
                parsed, controller.signal
            );

            if (!current()) {
                return null;
            }

            candidate = prepared;
            phase = "ready";
            pending = null;

            return candidate;
        } catch (error) {
            if (!current()) {
                return null;
            }

            cancel();
            throw error;
        }
    }

    function commit(reviewed, confirmed) {
        if (committing || phase !== "ready" ||
            reviewed !== candidate || confirmed !== true) {
            throw new Error("Current profile and explicit confirmation required.");
        }

        const profile = candidate;
        const applied = [];
        let imageRestore;
        committing = true;

        try {
            // All rollback snapshots are captured before applying any component.
            imageRestore = images.prepareProfileRestore(profile);
            const operations = [
                editor.prepareProfileRestore(profile.contact),
                disclosure.prepareProfileRestore(profile.sharing),
                imageRestore,
                themes.prepareProfileRestore(profile.themes),
                attribution.prepareProfileRestore(profile.attribution)
            ];

            for (const operation of operations) {
                // Include an operation even when apply() throws partway through.
                applied.push(operation);
                operation.apply();
            }

            const actual = captureProfile();

            if (codec.serializeProfile(actual) !== codec.serializeProfile(profile)) {
                throw new Error("Profile restoration verification mismatch.");
            }
        } catch (error) {
            let rollbackFailure = false;

            for (const operation of applied.reverse()) {
                try {
                    operation.rollback();
                } catch {
                    rollbackFailure = true;
                }
            }

            cancel();
            committing = false;

            if (rollbackFailure) {
                // Never retain a previously authorized artifact after an
                // exceptional rollback failure.
                window.FollowArtifactView.reset();
                panel.dispatchEvent(new Event("follow:contact-change"));
                throw new Error(
                    "Profile rollback failed. Reset the builder before sharing.",
                    { cause: error }
                );
            }

            throw error;
        }

        // Publication boundary: no asynchronous work or untrusted parsing here.
        // The original artifact remains authorized until restoration succeeds.
        try {
            imageRestore.finalize();
            window.FollowArtifactController.reset();
            panel.dispatchEvent(new Event("follow:contact-change"));
            window.FollowArtifactView.reset();
            return true;
        } finally {
            cancel();
            committing = false;
        }
    }

    function sourceChanged() {
        if (!committing) {
            cancel();
        }
    }

    panel.addEventListener("follow:contact-change", sourceChanged);
    panel.addEventListener("follow:artifact-source-change", sourceChanged);
    window.addEventListener("pagehide", cancel);

    Object.defineProperty(window, "FollowProfileTransaction", {
        value: Object.freeze({
            captureProfile,
            prepare,
            commit,
            cancel,
            getState() {
                return Object.freeze({ phase, candidate });
            }
        })
    });
})();
