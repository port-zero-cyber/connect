(function () {
    "use strict";

    const model = window.FollowContactModel;
    const editor = window.FollowContactEditor;
    const renderer = window.FollowContactPreview;

    const panel = document.querySelector(".editor-panel");
    const container = document.getElementById("sharing-preview");
    const status = document.getElementById("sharing-status");

    const fields = [...panel.querySelectorAll("[data-share-field]")];
    const links = [...panel.querySelectorAll("[data-share-link]")];

    let selectedContact = null;

    function renderSelection() {
        selectedContact = null;

        const contact = editor.getValidatedContact();
        const slots = editor.getValidatedLinkSlots();

        for (const control of links) {
            const slot = control.dataset.shareLink;
            const row = control.closest("[data-link-row]");

            const label = document.getElementById(`link-label-${slot}`);
            const url = document.getElementById(`link-url-${slot}`);

            if (row.hidden || (!label.value && !url.value)) {
                control.checked = false;
            }

            control.disabled = !contact || !slots.includes(slot);
        }

        if (!contact) {
            renderer.renderContact(container, null);
            status.textContent = "Sharing unavailable until invalid fields are corrected.";
            return;
        }

        const selection = { links: [] };

        for (const control of fields) {
            const field = control.dataset.shareField;

            if (control.checked && Object.hasOwn(model.fieldLimits, field)) {
                selection[field] = contact[field];
            }
        }

        for (const control of links) {
            if (control.checked && !control.disabled) {
                const index = slots.indexOf(control.dataset.shareLink);

                if (index >= 0) {
                    selection.links.push(contact.links[index]);
                }
            }
        }

        const projection = model.normalizeContact(selection);

        renderer.renderContact(
            container,
            projection,
            "No information selected for sharing."
        );

        if (!projection.displayName) {
            status.textContent = "Select a populated display name before sharing.";
            return;
        }

        selectedContact = model.normalizeContact(projection, true);

        status.textContent = "Review the selected information below, then choose an artifact.";
    }

    for (const control of [...fields, ...links]) {
        control.checked = false;
        control.addEventListener("change", renderSelection);
    }

    panel.addEventListener("follow:contact-change", renderSelection);

    function getProfilePreferences() {
        const slots = editor.getValidatedLinkSlots();

        return Object.freeze({
            fields: Object.freeze(fields.filter(control => control.checked)
                .map(control => control.dataset.shareField)),
            links: Object.freeze(slots.flatMap((slot, index) =>
                links.some(control => control.dataset.shareLink === slot && control.checked)
                    ? [index] : []
            ))
        });
    }

    function prepareProfileRestore(sharing) {
        const previous = [...fields, ...links].map(control => control.checked);

        function apply() {
            const slots = editor.getValidatedLinkSlots();

            for (const control of fields) {
                control.checked = sharing.fields.includes(control.dataset.shareField);
            }

            for (const control of links) {
                const index = slots.indexOf(control.dataset.shareLink);
                control.checked = index >= 0 && sharing.links.includes(index);
            }
        }

        function rollback() {
            [...fields, ...links].forEach((control, index) => {
                control.checked = previous[index];
            });
        }

        return Object.freeze({ apply, rollback });
    }

    Object.defineProperty(window, "FollowDisclosure", {
        value: Object.freeze({
            getProfilePreferences,
            prepareProfileRestore,
            reset() {
                for (const control of [...fields, ...links]) {
                    control.checked = false;
                }

                renderSelection();
            },

            getSelectedContact() {
                return selectedContact;
            }
        })
    });

    renderSelection();
})();
