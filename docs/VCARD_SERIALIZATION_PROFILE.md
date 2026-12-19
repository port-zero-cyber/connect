# 4o11o - vCard Serialization Profile

Target release: 1.0.0
Engineering checkpoint: Step 4.6

## Standards

- RFC 2425: MIME Content-Type for Directory Information.
- RFC 2426: vCard MIME Directory Profile.
- Serialization version: 3.0.
- Encoding: UTF-8 without BOM.
- Line endings: CRLF.
- Conservative folding limit: 75 UTF-8 bytes,
  including continuation indentation.

References:

- https://www.rfc-editor.org/rfc/rfc2425
- https://www.rfc-editor.org/rfc/rfc2426

## Serialization mappings

| Canonical fields | Property |
|---|---|
| displayName | FN |
| familyName, givenName | N |
| organization, department | ORG |
| jobTitle | TITLE |
| email | EMAIL |
| telephone | TEL |
| Street, city, region, postal code, country | ADR |
| Selected website URLs | URL |
| biography, conference | NOTE |

Conference information is identified by a fixed
Conference label within NOTE.

Mandatory N components remain empty when the
corresponding personal names are undisclosed.

Website URIs retain their validated canonical form.

## Disclosure boundary

The serializer consumes only the validated contact
projection supplied by FollowDisclosure.

It does not accept an arbitrary private contact
record or access the private contact editor.

Serialization alone does not authorize sharing.

Actual artifact generation requires an explicit
format-specific review and payload-bound authorization.
Relevant state changes must invalidate authorization
and generated artifacts.

## Representation boundaries

The initial contact QR and VCF profile is text-only.

Photographs, organization logos, custom website labels
and visual themes are not represented in this profile.

Selected information omitted by this profile must be
identified and explicitly acknowledged before export.

HTML contact cards and JSON profiles retain their
separately documented Phase 5 requirements.

This serialization profile does not remove or supersede
any approved end-state product requirement.

Valid VCF serialization must not be truncated or rejected
solely because the payload exceeds QR capacity.

## Verification

Requirements:
CON-FUN-008, CON-FUN-010, CON-FUN-012,
CON-FUN-019, CON-FUN-020, CON-SEC-009,
CON-SEC-010, CON-SEC-013, CON-NFR-006,
CON-NFR-009.

Threats:
THR-005, THR-007, THR-008, THR-013.

Acceptance criteria:
AC-006, AC-007, AC-017.

Native verification uses a separately implemented
test-only content-line parser.

Full artifact-level disclosure enforcement, browser
integration, QR decoding and physical-device
interoperability remain pending.

No release acceptance is established by this
implementation checkpoint alone.
