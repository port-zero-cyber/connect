# 4o11o - Application Threat Model

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-18
Owner: Richard Kelly
Status: Design baseline with bounded engineering evidence

Current implementation evidence is recorded in
PHASE_4_VERIFICATION.md. Final security acceptance
and residual risk approval remain pending.

## 1. Purpose

Identify threats affecting contact information,
application integrity, user privacy and generated
artifacts throughout the 4o11o information lifecycle.

The threat model uses STRIDE-informed analysis
adapted to a static, browser-only application.

## 2. Protected Assets

- User-entered contact information.
- Imported contact profiles.
- User-selected disclosure preferences.
- Profile photographs and organization logos.
- Generated QR codes and vCard files.
- Standalone HTML contact cards.
- Application source code and dependencies.
- Release artifacts and repository integrity.
- Existing published personal contact page.

## 3. Trust Boundaries

TB-001: User input and browser application.

TB-002: Imported files and application validation.

TB-003: Validated contact model and presentation.

TB-004: Contact model and artifact generation.

TB-005: Application and external websites.

TB-006: Source repository and published application.

TB-007: User-controlled exported files and recipients.

All imported information and user-provided values
shall be treated as untrusted.

## 4. Threat Register

### THR-001 - Cross-Site Scripting

Category: Tampering / Elevation of Privilege
Initial priority: High

Threat:
Untrusted contact fields or imported content are
interpreted as executable HTML or JavaScript.

Required controls:

- Safe DOM construction.
- Context-specific output encoding.
- No executable user-provided markup.
- Restrictive Content Security Policy where supported.

Requirements: CON-SEC-009, CON-SEC-013.

### THR-002 - Unsafe URL Handling

Category: Tampering / Information Disclosure
Initial priority: High

Threat:
Malicious or misleading URLs cause unintended
navigation, execution or contact-data disclosure.

Required controls:

- Parse and validate destination URLs.
- Allow only explicitly supported URL schemes.
- Reject executable URL schemes.
- Display destinations clearly.
- Prevent automatic destination requests.
- Require deliberate external navigation.

Requirements: CON-SEC-013, CON-SEC-017.

### THR-003 - Malicious Profile Imports

Category: Tampering / Denial of Service
Initial priority: High

Threat:
Malformed or oversized JSON profiles compromise
application state or availability.

Required controls:

- Enforce file size limits before parsing.
- Validate profile schemas and supported versions.
- Reject unexpected or prohibited properties.
- Bound field lengths and collection sizes.
- Prevent prototype pollution.
- Reject invalid imports without partial state changes.

Requirements: CON-SEC-009, CON-SEC-014.

### THR-004 - Unsafe Image Processing

Category: Tampering / Denial of Service
Initial priority: High

Threat:
Malicious, oversized or unsupported image files
compromise processing or disclose embedded metadata.

Required controls:

- Restrict supported image formats.
- Validate file signatures and dimensions.
- Enforce file size and decoded image limits.
- Reject active image formats.
- Re-encode accepted raster images.
- Remove embedded metadata from exported images.

Requirements: CON-SEC-013, CON-SEC-014.

### THR-005 - Contact Information Disclosure

Category: Information Disclosure
Initial priority: High

Threat:
Unselected or private contact information appears
in public-sharing artifacts or network requests.

Required controls:

- Explicit contact-field selection.
- Shared canonical disclosure projection.
- Preview selected information before export.
- Separate profile backups from sharing artifacts.
- No application-initiated contact-data transmission.
- Clear disclosure warnings.

Requirements: CON-SEC-004, CON-SEC-010,
CON-SEC-018, CON-FUN-008, CON-FUN-019.

### THR-006 - Persistent Data Retention

Category: Information Disclosure
Initial priority: High

Threat:
Contact information remains in application-managed
storage after the user completes a session.

Required controls:

- In-memory application state.
- No persistent contact-data storage.
- Clear state and generated previews on reset.
- Revoke unused temporary object URLs.
- Document browser-managed retention limitations.

Requirements: CON-SEC-006, CON-FUN-018.

### THR-007 - vCard Property Injection

Category: Tampering
Initial priority: High

Threat:
Untrusted values introduce unintended vCard
properties or malformed contact records.

Required controls:

- Context-specific vCard escaping.
- Controlled property definitions.
- Correct line ending and UTF-8 handling.
- Standards-based serialization.
- Independent parsing and compatibility tests.

Requirements: CON-SEC-013, CON-NFR-006.

### THR-008 - Export Injection

Category: Tampering / Elevation of Privilege
Initial priority: High

Threat:
Generated HTML or SVG artifacts contain
unintended executable content or remote resources.

Required controls:

- Script-free standalone contact HTML.
- Context-specific escaping.
- Controlled SVG generation.
- No arbitrary imported markup.
- No automatic remote resources.

Requirements: CON-SEC-009, CON-SEC-013.

### THR-009 - QR Encoding and Integrity Failure

Category: Tampering / Denial of Service
Initial priority: Medium

Threat:
Incorrect, oversized or visually degraded QR codes
produce unintended or unreadable information.

Required controls:

- Validate payload size before encoding.
- No silent truncation.
- Preserve black-on-white QR presentation.
- Maintain a four-module minimum quiet zone.
- Independently decode generated QR artifacts.
- Verify physical mobile-device scanning.

Requirements: CON-FUN-020, CON-THM-010,
CON-NFR-007, CON-NFR-008.

### THR-010 - Software Supply Chain Compromise

Category: Tampering / Elevation of Privilege
Initial priority: High

Threat:
Compromised dependencies or development tooling
introduce unauthorized application behavior.

Required controls:

- Minimize third-party dependencies.
- Pin dependency versions.
- Maintain dependency lockfiles.
- Verify bundled runtime dependency integrity.
- Review dependency security advisories.
- Preserve third-party licensing notices.
- Restrict CI workflow permissions.

Requirements: CON-SEC-008, CON-SEC-011,
CON-SEC-015, CON-NFR-011.

### THR-011 - Theme and CSS Injection

Category: Tampering / Information Disclosure
Initial priority: Medium

Threat:
Untrusted theme values introduce executable
content, remote resources or inaccessible controls.

Required controls:

- Allowlisted theme identifiers.
- Validated hexadecimal accent colors.
- No arbitrary CSS through the builder.
- Enforce accessibility contrast requirements.
- Keep QR colors independent of theme selection.

Requirements: CON-THM-003, CON-THM-004,
CON-THM-005, CON-THM-009, CON-THM-010.

### THR-012 - Unauthorized Release Modification

Category: Tampering
Initial priority: High

Threat:
Unauthorized repository or deployment changes
alter published application behavior.

Required controls:

- Isolated development branches.
- Explicit owner release authorization.
- Automated regression verification.
- Controlled repository access.
- Release artifact integrity verification.
- Preservation of existing published contact URLs.

Requirements: CON-SEC-011, CON-SEC-012,
CON-NFR-010.

### THR-013 - Resource Exhaustion

Category: Denial of Service
Initial priority: Medium

Threat:
Excessive input sizes or repeated artifact generation
consume disproportionate browser resources.

Required controls:

- Bound input lengths and collection sizes.
- Limit imported file and decoded image sizes.
- Bound QR payload capacity.
- Release temporary resources.
- Handle processing failures without corrupting state.

Requirements: CON-SEC-014, CON-FUN-020.

### THR-014 - Identity Misrepresentation

Category: Spoofing
Initial priority: Medium

Threat:
Users create contact cards that falsely represent
another person's identity or organization.

Required controls:

- Do not imply verified identity.
- Do not represent QR codes as authentication.
- Clearly describe contact information as user-provided.

Residual risk:

4o11o is not an identity verification service.
Without authentication or external identity validation,
the application cannot establish contact authenticity.

## 5. Residual Risks and Limitations

- Recipients can copy disclosed contact information.
- Printed QR payloads cannot be remotely revoked.
- Compromised browsers, extensions or devices may
  access locally processed information.
- Static hosting providers may retain request metadata.
- External websites operate outside application control.
- User-published contact cards may become publicly indexed.
- Contact identity authenticity is not verified.

These limitations shall be documented without introducing
a backend, authentication or centralized data collection.

## 6. Security Acceptance

All identified threats shall be mapped to appropriate
preventive controls, regression tests or documented
residual risk acceptance.

Initial threat priorities do not represent confirmed
vulnerabilities or verified residual risk ratings.

No security control shall be considered implemented
or verified solely because it appears in this document.

The threat model shall be reviewed when application
architecture or trust boundaries change.
