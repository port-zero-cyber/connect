# 4o11o - QR Encoding Profile

Target release: 1.0.0
Engineering checkpoint: Step 4.8

## Encoding

- Encoder: locally vendored Nayuki v1.8.0.
- QR Model 2, versions 1 through 40.
- UTF-8 byte-mode encoding.
- ECI assignment 26 for non-ASCII payloads.
- Minimum Medium error correction.
- Automatic enhancement without increasing version.
- Automatic mask and minimum suitable version selection.
- Deterministic immutable Boolean module matrix.

## Capacity

The supported maximum is 2331 ASCII bytes or
2330 UTF-8 bytes when ECI overhead is required.

Capacity validation occurs before QR segment construction.

Oversized payloads produce a controlled capacity error
containing byte length and supported maximum.

The application shall not truncate contact information,
remove selected fields, or reduce error correction
below Medium to accommodate oversized payloads.

VCF downloads remain independently available when
contact information exceeds QR capacity.

## Disclosure

Contact QR payloads originate exclusively from the
existing disclosure-filtered vCard serializer.

Website QR payloads originate from a single indexed
website in the validated sharing projection.

No arbitrary external destination is accepted by the
public QR encoder interface.

No network requests, navigation, persistent storage
or automatic information sharing are performed.

Encoding results are temporary, in-memory objects.
The result includes the exact payload to support
subsequent payload-bound authorization verification.

The artifact controller must invalidate and release
these objects when relevant state changes occur.

The encoder alone does not authorize artifact generation,
preview presentation, downloads or sharing.

## Presentation

Production QR rendering shall preserve:

- Black modules.
- White background.
- Minimum four-module quiet zone.
- Integer-aligned raster modules.
- Theme-independent readability.

Preview, PNG and SVG generation shall derive from
the same immutable module matrix.

## Verification

Requirements:
CON-FUN-010, CON-FUN-011, CON-FUN-013,
CON-FUN-020, CON-SEC-007, CON-SEC-008,
CON-SEC-017, CON-SEC-018, CON-THM-010,
CON-NFR-006, CON-NFR-007, CON-NFR-008,
CON-NFR-009.

Threats:
THR-002, THR-005, THR-009, THR-013.

Acceptance criteria:
AC-006, AC-007, AC-008, AC-009, AC-012, AC-017.

Native regression uses the approved test-only jsQR
decoder and an independent synthetic rasterization path.

Actual PNG and SVG export decoding, browser disclosure
enforcement, offline operation, artifact invalidation
and physical iOS and Android scanning remain mandatory.

No approved end-state product requirement is removed
or superseded by this encoding profile.
