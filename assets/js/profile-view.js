(function () {
    "use strict";

    const transaction = window.FollowProfileTransaction;
    const codec = window.FollowProfileCodec;
    const panel = document.querySelector(".editor-panel");
    const element = id => document.getElementById(id);
    const reviewButton = element("profile-review-backup");
    const backupReview = element("profile-backup-review");
    const backupDetails = element("profile-backup-details");
    const acknowledge = element("profile-backup-acknowledge");
    const download = element("profile-download");
    const file = element("profile-import-file");
    const importReview = element("profile-import-review");
    const importDetails = element("profile-import-details");
    const confirm = element("profile-import-confirm");
    const cancel = element("profile-import-cancel");
    const status = element("profile-status");

    let reviewedBackup = null;
    let reviewedImport = null;
    let preparing = false;
    let applying = false;
    let revision = 0;
    let temporaryURL = null;
    let releaseTimer = null;
    let suspended = false;

    function describe(profile, container) {
        container.replaceChildren();
        const list = document.createElement("dl");
        list.className = "preview-details";

        function detail(label, value) {
            const term = document.createElement("dt");
            const description = document.createElement("dd");
            term.textContent = label;
            description.textContent = value;
            list.append(term, description);
        }

        for (const field of Object.keys(window.FollowContactModel.fieldLimits)) {
            const label = panel.querySelector(`label[for="${field}"]`).textContent;
            const sharing = profile.sharing.fields.includes(field)
                ? "selected for sharing" : "private";
            detail(`${label} (${sharing})`, profile.contact[field] || "Not entered");
        }

        for (const [index, link] of profile.contact.links.entries()) {
            const sharing = profile.sharing.links.includes(index)
                ? "selected for sharing" : "private";
            detail(`Website ${index + 1} (${sharing})`, `${link.label}\n${link.url}`);
        }

        for (const [key, label] of [
            ["profilePhoto", "Profile photograph"],
            ["organizationLogo", "Organization logo"],
            ["organizationLogo2", "Additional organization logo"]
        ]) {
            const image = profile.images[key];
            const sharing = profile.sharing.images.includes(key)
                ? "selected for sharing" : "private";
            detail(`${label} (${sharing})`, image
                ? `${image.width} × ${image.height} PNG` : "Not included");
        }

        detail("Application theme", profile.themes.builderTheme);
        detail("Application accent", profile.themes.builderAccent || "Preset default");
        detail("Contact card theme", profile.themes.cardTheme);
        detail("Contact card accent", profile.themes.cardAccent || "Preset default");
        detail("Landing page attribution", profile.attribution.enabled
            ? "Created using 4o11o. (enabled)" : "Disabled");
        container.append(list);

        const group = document.createElement("div");
        group.className = "preview-images";
        for (const [key, label] of [
            ["profilePhoto", "Profile photograph"],
            ["organizationLogo", "Organization logo"],
            ["organizationLogo2", "Additional organization logo"]
        ]) {
            const image = profile.images[key];
            if (image) {
                const preview = document.createElement("img");
                preview.src = image.dataURL;
                preview.alt = label;
                preview.width = image.width;
                preview.height = image.height;
                group.append(preview);
            }
        }
        if (group.childElementCount) {
            container.append(group);
        }
    }

    function clearBackup() {
        reviewedBackup = null;
        backupDetails.replaceChildren();
        backupReview.hidden = true;
        acknowledge.checked = false;
        acknowledge.disabled = true;
        download.disabled = true;
    }

    function clearImport() {
        revision++;
        transaction.cancel();
        reviewedImport = null;
        preparing = false;
        importDetails.replaceChildren();
        importReview.hidden = true;
        confirm.disabled = true;
        cancel.disabled = true;
        file.value = "";
    }

    function releaseURL() {
        if (releaseTimer !== null) {
            clearTimeout(releaseTimer);
            releaseTimer = null;
        }
        if (temporaryURL !== null) {
            URL.revokeObjectURL(temporaryURL);
            temporaryURL = null;
        }
        download.disabled = suspended || !reviewedBackup || !acknowledge.checked;
    }

    function sourceChanged() {
        if (applying || suspended) {
            return;
        }
        const hadReview = Boolean(reviewedBackup || reviewedImport || preparing);
        clearBackup();
        clearImport();
        releaseURL();
        if (hadReview) {
            status.textContent = "Draft changed. Review the profile again.";
        }
    }

    reviewButton.addEventListener("click", () => {
        clearBackup();
        clearImport();
        try {
            const profile = transaction.captureProfile();
            const payload = codec.serializeProfile(profile);
            describe(profile, backupDetails);
            reviewedBackup = payload;
            backupReview.hidden = false;
            acknowledge.disabled = false;
            status.textContent = "Review the private backup and acknowledge the warning.";
        } catch {
            clearBackup();
            status.textContent = "Backup unavailable. Correct invalid fields and finish image processing first.";
        }
    });

    acknowledge.addEventListener("change", () => {
        download.disabled = suspended || !reviewedBackup ||
            !acknowledge.checked || temporaryURL !== null;
    });

    download.addEventListener("click", () => {
        if (suspended || !reviewedBackup || !acknowledge.checked || temporaryURL !== null) {
            return;
        }
        let anchor;
        try {
            const current = codec.serializeProfile(transaction.captureProfile());
            if (current !== reviewedBackup) {
                clearBackup();
                status.textContent = "Draft changed. Review the private backup again.";
                return;
            }
            temporaryURL = URL.createObjectURL(new Blob([reviewedBackup], {
                type: "application/json;charset=utf-8"
            }));
            anchor = document.createElement("a");
            anchor.href = temporaryURL;
            anchor.download = "4o11o-profile.json";
            document.body.append(anchor);
            anchor.click();
            clearBackup();
            status.textContent = "Private backup download requested. Keep the unencrypted file safe.";
            // Retain the URL briefly so the browser can begin the download.
            releaseTimer = setTimeout(releaseURL, 1000);
        } catch {
            releaseURL();
            clearBackup();
            status.textContent = "Backup download could not be prepared. Review the profile again.";
        } finally {
            anchor?.remove();
        }
    });

    file.addEventListener("change", async () => {
        const selected = file.files[0];
        clearImport();
        clearBackup();
        if (!selected || suspended) {
            return;
        }
        const attempt = revision;
        preparing = true;
        cancel.disabled = false;
        status.textContent = "Validating the profile locally.";
        try {
            const candidate = await transaction.prepare(selected);
            if (attempt !== revision || suspended) {
                return;
            }
            preparing = false;
            if (!candidate) {
                clearImport();
                status.textContent = "Profile preparation cancelled. Your draft has been retained.";
                return;
            }
            describe(candidate, importDetails);
            reviewedImport = candidate;
            importReview.hidden = false;
            confirm.disabled = false;
            status.textContent = "Review the imported profile before replacing the current draft.";
        } catch {
            if (attempt === revision && !suspended) {
                clearImport();
                status.textContent = "Profile rejected. Your draft has been retained.";
            }
        }
    });

    cancel.addEventListener("click", () => {
        clearImport();
        status.textContent = "Import cancelled. Your draft has been retained.";
    });

    confirm.addEventListener("click", () => {
        if (suspended || !reviewedImport || transaction.getState().candidate !== reviewedImport) {
            clearImport();
            status.textContent = "Profile review expired. Select the file again.";
            return;
        }
        applying = true;
        try {
            transaction.commit(reviewedImport, true);
            clearBackup();
            status.textContent = "Profile imported locally. Review selected information before sharing.";
        } catch (error) {
            status.textContent = error.message === "Profile rollback failed. Reset the builder before sharing."
                ? error.message
                : "Profile restoration did not complete. Check your draft before sharing.";
        } finally {
            applying = false;
            clearImport();
        }
    });

    panel.addEventListener("follow:contact-change", sourceChanged);
    panel.addEventListener("follow:artifact-source-change", sourceChanged);
    for (const id of ["builder-theme", "card-theme", "builder-accent", "card-accent"]) {
        element(id).addEventListener("input", sourceChanged);
        element(id).addEventListener("change", sourceChanged);
    }

    window.addEventListener("pagehide", () => {
        suspended = true;
        clearImport();
        clearBackup();
        releaseURL();
        status.textContent = "";
    });
    window.addEventListener("pageshow", () => {
        suspended = false;
    });

    clearBackup();
    clearImport();
})();
