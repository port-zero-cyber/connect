# 4o11o — Dual Organization Logo Interface Profile

Checkpoint: Step 5.20
Status: Local candidate; release authorization pending

## Requirement alignment

This bounded extension of CON-FUN-007 adds one optional second organization
logo alongside the existing profile photograph and organization logo. It
preserves the existing HTML export, sharing, QR and private profile boundaries.

## Three independent image slots

| Slot | Stable profile key | Editor control |
|---|---|---|
| Profile photograph | `profilePhoto` | `profile-photo` |
| Organization logo | `organizationLogo` | `organization-logo` |
| Additional organization logo | `organizationLogo2` | `organization-logo-2` |

Each slot permits one locally inspected and re-encoded PNG/JPEG image (input
limit 5 MiB; processed PNG at most 512×512 pixels). Each has independent
remove and public-sharing controls; no slot is shared automatically.

## Preview and export

The private draft can show all three locally processed images. The public
preview and the reviewed standalone HTML contain only explicitly selected
images in the established order. The existing responsive flex layout wraps
rather than overflowing on narrower screens. Website and contact QR payloads
never embed image pixels. Changing a selected image or its disclosure revokes
prior artifact authorization.

## JSON profile compatibility

The version-1 private profile schema retains its format and version number.
`organizationLogo2` is a *new optional property*, so existing version-1
profiles with no second logo remain valid and deterministic. New profiles
retain selected and unselected images in the private backup, with independent
public-sharing preferences. Unsupported image keys and missing sharing targets
fail closed. Image processing, transactional restore and rollback apply to all
three slots. The unchanged overall backup limit remains **5 MiB**, even if all
three images are present; larger backups are rejected rather than truncated.

## Security and verification

No backend, automatic upload, permanent storage, remote resource or third-party
image service is added. Only synthetic images may enter repository tests.
Required verification includes local lint, all native tests, full three-browser
Playwright regression, public/private disclosure, standalone HTML byte content,
legacy-profile import, three-image profile round-trip, reset and rollback.
Physical iOS/Android inspection remains a distinct release gate.

No commit, push, deployment or production activation is authorized.
