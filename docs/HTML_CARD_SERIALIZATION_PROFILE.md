# 4o11o - HTML Card Serialization Profile

Target release: 1.0.0
Implementation checkpoint: Step 5.3

## Purpose

Produce deterministic, editable, script-free standalone
contact HTML from the canonical disclosure projection.

## Input ownership

The serializer reads only:

- FollowDisclosure.getSelectedContact()
- FollowContactImages.getSelectedImages()
- FollowThemeController.getPreferences()

Private draft and private image retrieval are prohibited.

A valid selected display name is required.

## Representation

- UTF-8 HTML with LF line endings and a final newline.
- Controlled semantic markup.
- All populated selected canonical contact fields.
- Selected website labels and canonical HTTP/HTTPS URLs.
- Selected locally re-encoded PNG images.
- Current card theme and validated card accent.
- Explicit readable-information and unverified-identity notices.

The application theme is not exported.

Email addresses and telephone numbers are inert text.
Website navigation requires an intentional link activation.

## Security

User-provided text and attributes receive context-specific
HTML escaping. No arbitrary markup or CSS is accepted.

Theme palettes correspond to the existing themes.css
definitions. Custom card accents are independently checked
against the established minimum contrast requirement.

Processed image descriptors are bounded to 512 pixels per
dimension and 2 MiB of base64 characters per image.

The serializer checks the expected PNG data URI encoding,
signature and IHDR dimensions. Complete image decoding and
re-encoding are owned by the existing image processor.

The original generated document includes a restrictive CSP.
Only controlled embedded CSS and data URI images are permitted.
Scripts, automatic external resources, form submission,
objects and base URL changes are prohibited.

Manual modifications after download are outside the original
artifact security boundary.

## Interface

FollowHTMLCardSerializer.captureSelectedContact()

Returns an immutable snapshot containing:

- contact
- images
- cardTheme
- cardAccent
- payload

FollowHTMLCardSerializer.serializeSelectedContact()

Returns the complete standalone HTML string.

Neither operation creates object URLs, performs downloads,
writes persistent storage or modifies application state.

## Determinism

Equivalent canonical contact data, processed PNG bytes and
card appearance produce identical HTML strings.

The original processed image bytes may differ between browser
engines, consistent with the documented image encoding limits.

## Verification boundary

Native regression verifies the serialization contract and
negative input handling.

Artifact authorization, browser integration, actual download
verification, independent document parsing and network
observation remain subsequent implementation checkpoints.

No public release is authorized.
