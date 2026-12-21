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

        // Only the public sharing projection contains clickable links.
        // Private draft links remain informational text, not navigation.
        const isPublic = container.id === "sharing-preview";

        if (!isPublic) {
            for (const link of contact.links) {
                appendDetail(details, link.label, link.url);
            }
        }

        if (details.childElementCount > 0) {
            card.append(details);
        }

        if (isPublic && contact.links.length > 0) {
            const navigation = document.createElement("nav");

            navigation.className = "preview-link-cards";
            navigation.setAttribute("aria-label", "Shared website links");

            for (const link of contact.links) {
                const anchor = document.createElement("a");

                anchor.href = window.FollowContactModel.normalizeWebsite(link.url);
                anchor.target = "_blank";
                anchor.rel = "noopener noreferrer";
                anchor.className = "preview-link-card";
                anchor.textContent = link.label;

                navigation.append(anchor);
            }

            card.append(navigation);
        }

        if (isPublic && window.FollowAttribution?.isEnabled() !== false) {
            const footer = document.createElement("p");
            const anchor = document.createElement("a");

            footer.className = "preview-attribution";
            anchor.href = "https://port-zero-cyber.github.io/connect/create/";
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
            anchor.referrerPolicy = "no-referrer";
            anchor.textContent = "4o11o";
            footer.append("Created using ", anchor, ".");
            card.append(footer);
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
