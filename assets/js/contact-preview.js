(function () {
    "use strict";

    const editor = window.FollowContactEditor;
    const panel = document.querySelector(".editor-panel");
    const container = document.getElementById("contact-preview");

    const fieldLabels = Object.freeze({
        givenName: "Given name",
        familyName: "Family name",
        organization: "Organization",
        jobTitle: "Job title",
        department: "Department",
        email: "Email address",
        telephone: "Telephone",
        streetAddress: "Street address",
        city: "City",
        region: "State or region",
        postalCode: "Postal code",
        country: "Country",
        biography: "Biography",
        conference: "Conference"
    });

    function createTextElement(tag, text, className = "") {
        const element = document.createElement(tag);

        element.textContent = text;

        if (className) {
            element.className = className;
        }

        return element;
    }

    function appendDetail(list, label, value) {
        if (!value) {
            return;
        }

        list.append(
            createTextElement("dt", label),
            createTextElement("dd", value)
        );
    }

    function renderContact(container, contact, emptyMessage = "Your contact card will appear here.") {
        container.replaceChildren();



        if (!contact) {
            container.append(
                createTextElement(
                    "p",
                    "Preview unavailable until invalid fields are corrected."
                )
            );

            return;
        }

        const hasContent =
            contact.displayName ||
            Object.keys(fieldLabels).some(field => contact[field]) ||
            contact.links.length > 0;

        if (!hasContent) {
            container.append(
                createTextElement(
                    "p",
                    emptyMessage
                )
            );

            return;
        }

        const card = document.createElement("article");

        card.className = "preview-card-content";

        card.append(
            createTextElement(
                "h3",
                contact.displayName || "Display name not entered",
                "preview-name"
            )
        );

        const details = document.createElement("dl");

        details.className = "preview-details";

        for (const [field, label] of Object.entries(fieldLabels)) {
            appendDetail(details, label, contact[field]);
        }

        for (const link of contact.links) {
            appendDetail(details, link.label, link.url);
        }

        if (details.childElementCount > 0) {
            card.append(details);
        }

        container.append(card);
    }

    function renderPreview() {
        renderContact(container, editor.getValidatedContact());
    }

    Object.defineProperty(window, "FollowContactPreview", {
        value: Object.freeze({ renderContact })
    });

    panel.addEventListener(
        "follow:contact-change",
        renderPreview
    );

    renderPreview();
})();
