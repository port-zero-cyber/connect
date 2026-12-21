# 4o11o - JSON Profile Schema

Target release: 1.0.0
Schema version: 1
Implementation checkpoint: Step 5.7

## Purpose

User-controlled private profile portability.

Unlike public sharing artifacts, a profile may contain
all private contact information and processed images.

Profiles are readable and unencrypted.

## Canonical structure

Required root properties:

- format: "4o11o-profile"
- version: 1
- contact: all 15 canonical contact fields and links
- sharing: fields, links and images
- images: optional profilePhoto, organizationLogo and organizationLogo2 entries
- themes: builderTheme, builderAccent, cardTheme, cardAccent
- attribution: optional { enabled: boolean }; omitted legacy entries mean enabled

All previously required properties must be present.
New exports include attribution; older version-one profiles without it
remain valid and default to enabled on import. Unknown fields still fail closed.

Contact values and links use the existing contact model.
A valid unfinished draft may have an empty display name.

Sharing fields reference canonical field names.
Sharing links use zero-based indexes into contact.links.
Sharing images reference existing image entries.

Selections are unique and serialized in canonical order.
Selected empty contact fields may retain their preferences.

Each processed image descriptor contains exactly:

- mimeType: "image/png"
- width: positive integer
- height: positive integer
- dataURL: PNG base64 data URI

Theme names are restricted to the four existing presets.
Valid hexadecimal accents are normalized to uppercase.
Accent contrast must meet the existing 4.5:1 requirement.

## Resource limits

- Profile file: 5 MiB.
- Strict UTF-8 without BOM.
- Maximum JSON container depth: 8.
- Maximum object properties: 32.
- Maximum property name length: 64 characters.
- Maximum general JSON array length: 16.
- Maximum contact links: 10.
- Maximum image entries: 3 (profile photograph and two organization logos).
- Existing version 1 backups containing zero, one or two image entries remain valid.
- Each image slot has an independent optional public-sharing preference.
- The 5 MiB total profile file limit remains unchanged even when all three slots are used.
- Maximum processed image dimensions: 512 by 512.
- Maximum base64 characters per image: 2 MiB.

Unknown properties, missing required properties,
duplicate properties, unsupported versions, sparse arrays
and invalid sharing references are rejected.

Duplicate JSON keys are rejected before native parsing,
including equivalent escaped property names.

## Interface

FollowProfileCodec.normalizeProfile(value)

Validates and returns an immutable canonical candidate.

FollowProfileCodec.serializeProfile(value)

Produces deterministic formatted JSON with a final newline.

FollowProfileCodec.parseProfile(bytes)

Accepts bounded Uint8Array UTF-8 input, checks its structure,
parses JSON and returns a validated canonical candidate.

## Security boundary

The codec performs structural and semantic validation.
PNG descriptors receive bounded signature and header checks.

These checks do not establish complete PNG validity.
Imported images must subsequently pass the established
image inspection, decoding and re-encoding pipeline.

The codec does not read or modify active application state,
restore profiles, initiate downloads, persist information
or perform network operations.

Artifact authorization and generated artifacts are not
part of the profile schema.

## Subsequent checkpoints

- Coordinated transactional state restoration.
- Complete image processing before state replacement.
- Private backup warnings and explicit acknowledgment.
- User-controlled import confirmation and cancellation.
- Independent browser round-trip and security regression.

No deployment or public release is authorized.
