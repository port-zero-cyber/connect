# 4o11o - Acceptance Criteria

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-21
Owner: Richard Kelly
Status: 18 PASS; 0 PENDING; public builder v1.0.0 released December 21, 2026

## Acceptance Governance

All applicable criteria are mandatory release gates.
Verification evidence shall identify the tested commit,
test method, environment, observed result and limitations.

Synthetic contact information shall be used during testing.
Automated tests do not replace required physical-device testing.

No criterion is accepted solely because it is documented.
Release requires owner approval.

## AC-001 - Deployment and backward compatibility

Requirements: CON-DST-001, CON-DST-006, CON-SEC-012

Threats: THR-012

Verification method: Browser and deployment verification

Acceptance criteria:

Static application routes resolve in the candidate environment. Existing personal contact information and published URLs remain functional. Production publication requires owner authorization.

Status: PASS

## AC-002 - Offline distribution and source portability

Requirements: CON-DST-002, CON-DST-003, CON-DST-004, CON-SEC-008, CON-NFR-012

Threats: THR-010

Verification method: Offline browser verification

Acceptance criteria:

Downloaded application operates directly from the filesystem with networking disabled and without an application server. Source remains editable. No external runtime dependencies are required.

Status: PASS

## AC-003 - Licensing and dependency governance

Requirements: CON-DST-005, CON-SEC-015, CON-NFR-011

Threats: THR-010

Verification method: Source and dependency inspection

Acceptance criteria:

MIT license is present. Dependencies are justified, version-pinned and integrity-verified. Applicable third-party notices are preserved and security advisories reviewed.

Status: PASS

## AC-004 - Contact creation and responsive interface

Requirements: CON-FUN-001, CON-FUN-002, CON-FUN-003, CON-FUN-004, CON-FUN-005, CON-FUN-006, CON-NFR-001, CON-NFR-005

Threats: THR-001, THR-013

Verification method: Unit and browser regression

Acceptance criteria:

All approved contact fields operate correctly. Optional fields remain optional. Invalid or oversized values are handled safely. Untrusted text cannot execute. Supported desktop and mobile layouts remain usable.

Status: PASS

## AC-005 - Image processing security

Requirements: CON-FUN-007, CON-SEC-014

Threats: THR-004, THR-013

Verification method: Unit and browser negative-path testing

Acceptance criteria:

Supported raster images are validated and re-encoded locally. Invalid signatures, active formats, oversized files and excessive dimensions are rejected. Exported images contain no original embedded metadata.

Status: PASS

## AC-006 - Disclosure selection and preview

Requirements: CON-FUN-008, CON-FUN-009, CON-FUN-019, CON-SEC-010, CON-SEC-018

Threats: THR-005, THR-014

Verification method: Unit and browser regression

Acceptance criteria:

Only explicitly selected information appears in contact-sharing artifacts. Preview and exported content agree. Backup disclosures are distinguished from public sharing. Users receive readable-data and unverified-identity notices.

Status: PASS

## AC-007 - vCard serialization

Requirements: CON-FUN-010, CON-FUN-012, CON-NFR-006

Threats: THR-007

Verification method: Unit and independent parser verification

Acceptance criteria:

Valid UTF-8 vCard files and contact QR payloads preserve intended contact information. Escaping and line endings are correct. Untrusted values cannot introduce unintended properties.

Status: PASS

## AC-008 - URL validation and website QR

Requirements: CON-FUN-011, CON-SEC-017

Threats: THR-002

Verification method: Unit and browser negative-path testing

Acceptance criteria:

Supported website URLs encode correctly. Unsafe schemes and malformed destinations are rejected. Entering or previewing links does not trigger network requests. External navigation requires user action.

Status: PASS

## AC-009 - QR generation and artifact integrity

Requirements: CON-FUN-013, CON-FUN-020, CON-THM-010, CON-NFR-007

Threats: THR-009, THR-013

Verification method: Independent QR decoding

Acceptance criteria:

PNG and SVG QR exports independently decode to the exact intended payload. Black-on-white presentation and four-module minimum quiet zone are preserved. Oversized payloads are rejected without silent truncation.

Status: PASS

## AC-010 - Standalone HTML export security

Requirements: CON-FUN-014, CON-SEC-013

Threats: THR-001, THR-008

Verification method: Source inspection and browser regression

Acceptance criteria:

Exported contact HTML is editable, script-free and safely encoded. Imported content cannot introduce executable markup or automatic remote resources. Generated SVG contains only controlled content.

Status: PASS

## AC-011 - Profile import and export

Requirements: CON-FUN-015, CON-SEC-009

Threats: THR-003

Verification method: Unit and browser negative-path testing

Acceptance criteria:

Supported JSON profiles round-trip correctly. Unsupported versions, malformed structures, prohibited properties and oversized files are rejected without partial state changes.

Status: PASS

## AC-012 - Conference and physical-device compatibility

Requirements: CON-FUN-016, CON-NFR-008

Threats: THR-009

Verification method: Browser and physical-device testing

Acceptance criteria:

Full-screen QR presentation remains readable. Physical iOS and Android devices successfully scan supported contact and URL QR codes and import supported contact data.

Status: PASS

## AC-013 - State reset and retention

Requirements: CON-FUN-018, CON-SEC-006

Threats: THR-006

Verification method: Browser storage and lifecycle verification

Acceptance criteria:

Reset clears application-managed contact state, previews and generated artifacts. Temporary object URLs are released. No contact data is persisted in application-managed browser storage.

Status: PASS

## AC-014 - Browser-local processing and network privacy

Requirements: CON-SEC-001, CON-SEC-002, CON-SEC-003, CON-SEC-004, CON-SEC-005, CON-SEC-007, CON-SEC-016

Threats: THR-005, THR-006

Verification method: Network observation and source inspection

Acceptance criteria:

Contact creation, customization and artifact generation operate locally with no unauthorized outbound requests. No accounts, backend, analytics or contact-data collection exist. Hosting-provider logging limitations are documented.

Status: PASS

## AC-015 - Theme customization

Requirements: CON-THM-001, CON-THM-002, CON-THM-003, CON-THM-006, CON-THM-007, CON-THM-008, CON-THM-011

Threats: THR-011

Verification method: Unit and browser regression

Acceptance criteria:

All four presets work. Valid custom accents render correctly. Builder and card themes are independently configurable. Preferences survive user-controlled export and import. Reset restores defaults.

Status: PASS

## AC-016 - Accessibility and theme security

Requirements: CON-THM-004, CON-THM-005, CON-THM-009, CON-NFR-002, CON-NFR-003, CON-NFR-004

Threats: THR-011

Verification method: Accessibility and negative-path testing

Acceptance criteria:

Normal text meets the 4.5:1 contrast requirement. Keyboard navigation, focus indicators, labels and applicable WCAG 2.2 AA criteria are verified. Invalid theme values cannot inject CSS or trigger network requests.

Status: PASS

## AC-017 - Deterministic artifact generation

Requirements: CON-NFR-009

Threats: THR-009

Verification method: Repeatability testing

Acceptance criteria:

Equivalent validated inputs and configuration produce identical serialized data and deterministic artifact contents. Any environment-dependent output limitations are explicitly documented.

Status: PASS

## AC-018 - Regression and release governance

Requirements: CON-SEC-011, CON-NFR-010

Threats: THR-010, THR-012

Verification method: Automated CI and owner acceptance

Acceptance criteria:

Required unit, browser and security regressions pass against the release candidate. CI permissions are restricted. Evidence identifies the exact tested commit. No production release occurs without owner authorization.

Status: PASS

## Release Disposition

Supported results: PASS, FAIL, BLOCKED, PENDING.

Failures and blockers require documented resolution.
Residual risks require explicit owner acceptance.
Owner separately authorized controlled public v1.0.0 deployment on December 21, 2026.
The public builder is live. Tags, GitHub Releases and offline ZIP distribution
remain separately controlled.
