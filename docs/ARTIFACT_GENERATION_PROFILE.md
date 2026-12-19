# 4o11o - Artifact Generation Profile

Target release: 1.0.0
Engineering checkpoint: Step 4.10

## Supported artifacts

- 4o11o-contact-qr.png
- 4o11o-contact-qr.svg
- 4o11o-website-qr.png
- 4o11o-website-qr.svg
- 4o11o-contact.vcf

Filenames contain no user-controlled information.

## QR presentation

PNG and SVG derive from the same validated module matrix.

- Black modules on an opaque white background.
- Four-module quiet zone.
- Eight raster pixels per module.
- Maximum dimensions of 1480 by 1480 pixels.
- Fixed SVG markup and integer module geometry.
- No contact text, scripts or external resources in SVG.

QR rendering remains independent of all theme settings.

## Serialization

VCF Blob contents originate exclusively from the
existing disclosure-filtered vCard serializer.

UTF-8 bytes and CRLF line endings are preserved.

## Resource ownership

The generator creates temporary Blob artifacts.
It does not create object URLs, initiate downloads,
retain generated artifacts or authorize sharing.

Temporary canvas backing stores are released after
PNG generation completes or fails.

The subsequent artifact controller shall own
authorization, previews, object URLs, invalidation,
asynchronous stale-result rejection and reset.

## Determinism

Equivalent inputs produce deterministic SVG bytes,
VCF bytes and decoded PNG pixel contents.

Browser-native PNG compression and ancillary metadata
may vary between browser engines. Cross-engine
PNG byte-for-byte equivalence is not guaranteed.

## Verification

Applicable criteria:
AC-002, AC-006, AC-007, AC-008, AC-009,
AC-010, AC-013, AC-014, AC-017.

The isolated browser fixture verifies actual PNG,
SVG and VCF Blob contents using synthetic data.

Actual artifact bytes, independent QR decoding,
binary pixel geometry, quiet zones, controlled SVG
markup and invalid-input rejection are verified.

Application-level disclosure, download lifecycle,
theme integration and physical-device verification
remain mandatory subsequent acceptance gates.

No approved product requirement is removed.
