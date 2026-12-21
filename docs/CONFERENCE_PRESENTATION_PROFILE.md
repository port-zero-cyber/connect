# 4o11o - Full-Screen Conference Presentation Profile

Implementation checkpoint: Step 5.12
Verification checkpoint: Step 5.13

## Scope and authority

The conference view displays only a currently authorized contact or
website QR PNG artifact from FollowArtifactController. The existing
review, disclosure and QR generation flow remains authoritative.
VCF and standalone HTML artifacts cannot activate presentation.

The QR PNG is black-on-white and contains the existing four-module
quiet zone. Presentation does not create a new QR matrix, generate
additional QR artifacts or create/revoke any QR Blob URL. The ready
artifact's URL is used directly while authorized.

## User experience

A disabled-by-default "Present QR code" control becomes available
only while the existing QR PNG is ready. Presentation uses a modal
dialog with a large responsive image, an explicit exit control,
readable-data and self-reported identity notices, and an accessible
heading indicating contact versus website QR.

The stage requests native browser fullscreen from a direct user
interaction. If fullscreen is unsupported or rejected, the modal
dialog remains available as an expanded-view fallback. The dialog
is keyboard operable, Escape-dismissible and restores focus to the
launch control where possible.

No raw contact fields or website links are rendered as additional
presentation text. The code itself still encodes the explicitly
reviewed information and may be scanned by anyone who can see it.

## Lifecycle and security

- The conference module observes the accepted artifact view's ready
  and invalidated output, and listens for editing-source changes.
- Changing reviewed information, mode, current QR artifact, or
  completing profile replacement closes the view.
- Fullscreen exit, explicit close, Escape, and pagehide release
  the presentation image reference without taking ownership of the
  controller's Blob URL.
- Native fullscreen and fallback modal use existing local assets,
  with no external requests, storage, accounts or dependencies.
- All QR pixels are unmodified. Custom card and builder themes do
  not recolor QR modules.

## Verification boundaries

Step 5.12: focused browser checks plus bounded regression for
QR generation, authorization, lifecycle, UI/keyboard, and offline
operation in Chromium, Firefox and WebKit.

Step 5.13: independent comprehensive conference accessibility,
quiet-zone, native/fullscreen fallback, and negative-path tests.
Physical iOS and Android scan interoperability remains pending.

This is not a conference badge design or lock-screen export.
Neither deployment nor production release is authorized.
