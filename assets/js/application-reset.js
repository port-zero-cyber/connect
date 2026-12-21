(function () {
    "use strict";

    const button = document.getElementById("reset-builder");
    const status = document.getElementById("reset-status");
    const panel = document.querySelector(".editor-panel");

    button.addEventListener("click", () => {
        const confirmed = window.confirm(
            "Clear all contact information, images, sharing selections and themes? " +
            "Previously downloaded or shared files will not be deleted."
        );

        if (!confirmed) {
            status.textContent = "Reset cancelled. Your draft has been retained.";
            return;
        }

        window.FollowDisclosure.reset();
        window.FollowContactImages.reset();
        window.FollowContactEditor.reset();
        window.FollowThemeController.reset();
        window.FollowAttribution.reset();
        window.FollowArtifactView.reset();

        for (const section of panel.querySelectorAll("details")) {
            section.open = section.id === "personal-identity";
        }

        status.textContent = "Builder reset. Local draft information cleared.";

        document.getElementById("displayName").focus();
    });
})();
