(function () {
    "use strict";

    const model = window.FollowContactModel;
    const panel = document.querySelector(".editor-panel");
    const status = document.getElementById("editor-status");
    const fields = [...panel.querySelectorAll("[data-contact-field]")];
    const rows = [...panel.querySelectorAll("[data-link-row]")];
    const addButton = document.getElementById("add-link");

    let validatedContact = null;
    let validatedLinkSlots = Object.freeze([]);

    function setError(control, errorElement, message) {
        control.setAttribute("aria-invalid", String(Boolean(message)));
        errorElement.textContent = message;
    }

    function validateDraft() {
        validatedContact = null;

        validatedLinkSlots = Object.freeze([]);

        const draft = { links: [] };
        const linkSlots = [];
        let invalid = false;

        for (const control of fields) {
            const field = control.dataset.contactField;
            const errorElement = document.getElementById(`${field}-error`);

            draft[field] = control.value;

            try {
                model.normalizeContact({ [field]: control.value });
                setError(control, errorElement, "");
            } catch (error) {
                invalid = true;
                setError(control, errorElement, error.message);
            }
        }

        for (const row of rows) {
            const index = row.dataset.linkRow;
            const label = document.getElementById(`link-label-${index}`);
            const url = document.getElementById(`link-url-${index}`);
            const errorElement = document.getElementById(`link-error-${index}`);

            let message = "";

            if (!row.hidden && (label.value || url.value)) {
                const link = {
                    label: label.value,
                    url: url.value
                };

                try {
                    model.normalizeContact({ links: [link] });
                    draft.links.push(link);
                    linkSlots.push(index);
                } catch (error) {
                    invalid = true;
                    message = error.message;
                }
            }

            setError(label, errorElement, message);
            setError(url, errorElement, message);
        }

        if (invalid) {
            status.textContent = "Correct the highlighted fields. Your draft has been retained.";
            panel.dispatchEvent(new Event("follow:contact-change"));
            return;
        }

        validatedContact = model.normalizeContact(draft);
        validatedLinkSlots = Object.freeze(linkSlots);

        status.textContent = validatedContact.displayName
            ? "Contact draft validated locally."
            : "Draft valid. A display name is required before sharing.";

        panel.dispatchEvent(new Event("follow:contact-change"));
    }

    function updateLinkCapacity() {
        addButton.disabled = rows.every(row => !row.hidden);
    }

    addButton.addEventListener("click", () => {
        const row = rows.find(candidate => candidate.hidden);

        if (row) {
            row.hidden = false;
            row.querySelector("input").focus();
        }

        updateLinkCapacity();
        validateDraft();
    });

    for (const row of rows) {
        row.querySelector("[data-remove-link]").addEventListener("click", () => {
            for (const input of row.querySelectorAll("input:not([type=checkbox])")) {
                input.value = "";
            }

            row.querySelector("[data-share-link]").checked = false;
            row.hidden = true;

            updateLinkCapacity();
            validateDraft();
            addButton.focus();
        });
    }

    panel.addEventListener("input", validateDraft);

    Object.defineProperty(window, "FollowContactEditor", {
        value: Object.freeze({
            reset() {
                for (const control of fields) {
                    control.value = "";
                }

                for (const [index, row] of rows.entries()) {
                    for (const input of row.querySelectorAll("input")) {
                        if (input.type === "checkbox") {
                            input.checked = false;
                        } else {
                            input.value = "";
                        }
                    }

                    row.hidden = index !== 0;
                }

                updateLinkCapacity();
                validateDraft();
            },

            getValidatedContact() {
                return validatedContact;
            },
            getValidatedLinkSlots() {
                return validatedLinkSlots;
            }
        })
    });

    updateLinkCapacity();
    validateDraft();
})();
