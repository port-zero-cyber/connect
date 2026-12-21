(function () {
    "use strict";

    const MAX_BYTES = 5 * 1024 * 1024;
    const MAX_DIMENSION = 4096;
    const MAX_PIXELS = 12000000;
    const OUTPUT_DIMENSION = 512;

    const panel = document.querySelector(".editor-panel");
    const editor = window.FollowContactEditor;
    const disclosure = window.FollowDisclosure;

    const slots = [
        { key: "profilePhoto", id: "profile-photo", alt: "Profile photograph" },
        { key: "organizationLogo", id: "organization-logo", alt: "Organization logo" },
        { key: "organizationLogo2", id: "organization-logo-2", alt: "Additional organization logo" }
    ].map(definition => ({
        ...definition,
        input: document.getElementById(definition.id),
        share: document.getElementById(`share-${definition.id}`),
        remove: document.getElementById(`remove-${definition.id}`),
        status: document.getElementById(`${definition.id}-status`),
        controller: null,
        image: null
    }));

    function checkDimensions(width, height) {
        if (
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 1 ||
            height < 1 ||
            width > MAX_DIMENSION ||
            height > MAX_DIMENSION ||
            width * height > MAX_PIXELS
        ) {
            throw new Error(
                "Unsupported image dimensions. Use a PNG or JPEG " +
                "between 1 and 4,096 pixels per side, with no more " +
                "than 12 million pixels total."
            );
        }
    }

    function inspectPNG(bytes, view) {
        const signature = [137, 80, 78, 71, 13, 10, 26, 10];

        if (
            bytes.length < 33 ||
            !signature.every((value, index) => bytes[index] === value) ||
            view.getUint32(8) !== 13 ||
            String.fromCharCode(...bytes.subarray(12, 16)) !== "IHDR"
        ) {
            throw new Error("Invalid PNG signature or header.");
        }

        const width = view.getUint32(16);
        const height = view.getUint32(20);

        checkDimensions(width, height);

        let offset = 8;
        let hasData = false;

        while (offset + 12 <= bytes.length) {
            const length = view.getUint32(offset);
            const end = offset + length + 12;

            if (end > bytes.length) {
                throw new Error("Invalid PNG chunk length.");
            }

            const type = String.fromCharCode(
                ...bytes.subarray(offset + 4, offset + 8)
            );

            if (["acTL", "fcTL", "fdAT"].includes(type)) {
                throw new Error("Animated PNG images are unsupported.");
            }

            if (type === "IDAT") {
                hasData = true;
            }

            if (type === "IEND") {
                if (length !== 0 || end !== bytes.length || !hasData) {
                    throw new Error("Invalid PNG termination.");
                }

                return;
            }

            offset = end;
        }

        throw new Error("Incomplete PNG image.");
    }

    function inspectJPEG(bytes, view) {
        if (
            bytes.length < 4 ||
            bytes[0] !== 255 ||
            bytes[1] !== 216 ||
            bytes[bytes.length - 2] !== 255 ||
            bytes[bytes.length - 1] !== 217
        ) {
            throw new Error("Invalid JPEG signature.");
        }

        let offset = 2;

        while (offset < bytes.length) {
            if (bytes[offset++] !== 255) {
                throw new Error("Invalid JPEG marker.");
            }

            while (bytes[offset] === 255) {
                offset++;
            }

            const marker = bytes[offset++];

            if (marker === 218 || marker === 217) {
                break;
            }

            if (offset + 2 > bytes.length) {
                break;
            }

            const length = view.getUint16(offset);

            if (length < 2 || offset + length > bytes.length) {
                throw new Error("Invalid JPEG segment.");
            }

            if ([192, 193, 194].includes(marker)) {
                if (length < 8 || bytes[offset + 2] !== 8) {
                    throw new Error("Unsupported JPEG frame.");
                }

                checkDimensions(
                    view.getUint16(offset + 5),
                    view.getUint16(offset + 3)
                );

                return;
            }

            offset += length;
        }

        throw new Error("Unsupported or incomplete JPEG image.");
    }

    async function processImage(file, signal) {
        if (
            !file ||
            file.size < 1 ||
            file.size > MAX_BYTES ||
            !["image/png", "image/jpeg"].includes(file.type)
        ) {
            throw new Error("Choose a PNG or JPEG image up to 5 MiB.");
        }

        const bytes = new Uint8Array(await file.arrayBuffer());

        if (signal.aborted) {
            throw new Error("Image processing cancelled.");
        }

        const view = new DataView(bytes.buffer);

        if (file.type === "image/png") {
            inspectPNG(bytes, view);
        } else {
            inspectJPEG(bytes, view);
        }

        const source = URL.createObjectURL(
            new Blob([bytes], { type: file.type })
        );

        const image = new Image();

        try {
            await new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    finish(new Error("Image decoding timed out."));
                }, 10000);

                function cancel() {
                    finish(new Error("Image processing cancelled."));
                }

                function finish(error) {
                    clearTimeout(timer);
                    signal.removeEventListener("abort", cancel);
                    image.onload = null;
                    image.onerror = null;

                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                }

                image.onload = () => finish();
                image.onerror = () => finish(new Error("Image decoding failed."));

                signal.addEventListener("abort", cancel, { once: true });

                if (signal.aborted) {
                    cancel();
                } else {
                    image.src = source;
                }
            });

            if (signal.aborted) {
                throw new Error("Image processing cancelled.");
            }

            checkDimensions(image.naturalWidth, image.naturalHeight);

            const scale = Math.min(
                1,
                OUTPUT_DIMENSION / Math.max(
                    image.naturalWidth,
                    image.naturalHeight
                )
            );

            const canvas = document.createElement("canvas");

            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

            const context = canvas.getContext("2d");

            if (!context) {
                throw new Error("Local image processing unavailable.");
            }

            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            const dataURL = canvas.toDataURL("image/png");

            if (!dataURL.startsWith("data:image/png;base64,")) {
                throw new Error("Image re-encoding failed.");
            }

            return Object.freeze({
                mimeType: "image/png",
                width: canvas.width,
                height: canvas.height,
                dataURL
            });
        } finally {
            image.removeAttribute("src");
            URL.revokeObjectURL(source);
        }
    }

    function getImages(selectedOnly) {
        const result = {};

        if (selectedOnly
            ? !disclosure.getSelectedContact()
            : !editor.getValidatedContact()) {
            return Object.freeze(result);
        }

        for (const slot of slots) {
            if (slot.image && (!selectedOnly || slot.share.checked)) {
                result[slot.key] = slot.image;
            }
        }

        return Object.freeze(result);
    }

    function renderImages(container, images) {
        container.querySelector(".preview-images")?.remove();

        if (Object.keys(images).length === 0) {
            return;
        }

        const group = document.createElement("div");

        group.className = "preview-images";

        for (const slot of slots) {
            if (images[slot.key]) {
                const element = document.createElement("img");

                element.src = images[slot.key].dataURL;
                element.alt = slot.alt;
                element.width = images[slot.key].width;
                element.height = images[slot.key].height;

                group.append(element);
            }
        }

        container.prepend(group);
    }

    function refresh() {
        renderImages(
            document.getElementById("contact-preview"),
            getImages(false)
        );

        renderImages(
            document.getElementById("sharing-preview"),
            getImages(true)
        );

        panel.dispatchEvent(new Event("follow:artifact-source-change"));
    }

    function clearSlot(slot) {
        slot.controller?.abort();
        slot.controller = null;
        slot.image = null;
        slot.share.checked = false;
        slot.share.disabled = true;
        slot.remove.disabled = true;
        slot.input.value = "";

        refresh();
    }

    for (const slot of slots) {
        slot.share.checked = false;

        slot.input.addEventListener("change", async () => {
            const file = slot.input.files[0];

            clearSlot(slot);

            if (!file) {
                slot.status.textContent = "No image selected.";
                return;
            }

            const controller = new window.AbortController();

            slot.controller = controller;
            slot.remove.disabled = false;
            slot.status.textContent = "Processing image locally.";

            try {
                const result = await processImage(file, controller.signal);

                if (slot.controller !== controller) {
                    return;
                }

                slot.image = result;
                slot.share.disabled = false;
                slot.status.textContent = "Image processed locally.";
            } catch (error) {
                if (slot.controller !== controller) {
                    return;
                }

                slot.remove.disabled = true;
                slot.status.textContent = error.message;
            } finally {
                if (slot.controller === controller) {
                    slot.controller = null;
                    refresh();
                }
            }
        });

        slot.remove.addEventListener("click", () => {
            clearSlot(slot);
            slot.status.textContent = "Image removed.";
            slot.input.focus();
        });

        slot.share.addEventListener("change", refresh);
    }

    panel.addEventListener("follow:contact-change", refresh);
    panel.addEventListener("change", refresh);

    const preparedProfiles = new WeakSet();

    function getProfileState() {
        if (slots.some(slot => slot.controller)) {
            throw new Error("Wait for current image processing to finish.");
        }

        const images = {};
        const selected = [];

        for (const slot of slots) {
            if (slot.image) {
                images[slot.key] = slot.image;

                if (slot.share.checked) {
                    selected.push(slot.key);
                }
            }
        }

        return Object.freeze({
            images: Object.freeze(images),
            selected: Object.freeze(selected)
        });
    }

    async function prepareProfileImages(profile, signal) {
        // Revalidate before decoding; never trust caller-supplied descriptors.
        const candidate = window.FollowProfileCodec.normalizeProfile(profile);
        const result = {};

        for (const slot of slots) {
            if (signal.aborted) {
                throw new Error("Profile preparation cancelled.");
            }

            const descriptor = candidate.images[slot.key];

            if (!descriptor) {
                continue;
            }

            const bytes = Uint8Array.from(
                window.atob(descriptor.dataURL.split(",")[1]),
                character => character.charCodeAt(0)
            );

            const file = new File([bytes], "profile-image.png", {
                type: "image/png"
            });

            const processed = await processImage(file, signal);

            if (processed.width !== descriptor.width ||
                processed.height !== descriptor.height) {
                throw new Error("Profile image dimension mismatch.");
            }

            result[slot.key] = processed;
        }

        if (signal.aborted) {
            throw new Error("Profile preparation cancelled.");
        }

        const prepared = window.FollowProfileCodec.normalizeProfile({
            ...candidate,
            images: result
        });

        preparedProfiles.add(prepared);

        return prepared;
    }

    function prepareProfileRestore(profile) {
        if (!preparedProfiles.has(profile)) {
            throw new Error("Prepared profile images required.");
        }

        if (slots.some(slot => slot.controller)) {
            throw new Error("Wait for current image processing to finish.");
        }

        const previous = slots.map(slot => ({
            image: slot.image,
            checked: slot.share.checked,
            disabled: slot.share.disabled,
            removeDisabled: slot.remove.disabled,
            status: slot.status.textContent
        }));

        function apply() {
            for (const slot of slots) {
                slot.image = profile.images[slot.key] || null;
                slot.share.checked = Boolean(slot.image) &&
                    profile.sharing.images.includes(slot.key);
                slot.share.disabled = !slot.image;
                slot.remove.disabled = !slot.image;
                slot.status.textContent = slot.image
                    ? "Image processed locally." : "";
            }
        }

        function rollback() {
            slots.forEach((slot, index) => {
                const state = previous[index];
                slot.image = state.image;
                slot.share.checked = state.checked;
                slot.share.disabled = state.disabled;
                slot.remove.disabled = state.removeDisabled;
                slot.status.textContent = state.status;
            });
        }

        function finalize() {
            // A file input cannot be restored programmatically. Clear it only
            // after every fallible restoration operation has succeeded.
            for (const slot of slots) {
                slot.input.value = "";
            }
        }

        return Object.freeze({ apply, rollback, finalize });
    }

    Object.defineProperty(window, "FollowContactImages", {
        value: Object.freeze({
            getProfileState,
            prepareProfileImages,
            prepareProfileRestore,
            reset() {
                for (const slot of slots) {
                    clearSlot(slot);
                    slot.status.textContent = "";
                }
            },

            getPrivateImages() {
                return getImages(false);
            },
            getSelectedImages() {
                return getImages(true);
            }
        })
    });

    refresh();
})();
