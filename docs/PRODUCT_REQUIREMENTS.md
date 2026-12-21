# 4o11o - Product Requirements

Version: 1.0.0
Document version: 1.0
Date: 2026-12-18
Owner: Richard Kelly

## 1. Project Mission

4o11o is a free, open-source, security-first digital
contact card and QR code generator that empowers
individuals to create, customize and share their
identities while retaining control of their information.

Primary tagline: Get my 411.
Functional tagline: Create. Scan. Share.

## 2. Intended Audience

- Cybersecurity conference attendees.
- Business and technology professionals.
- Job seekers and recruiters.
- Independent consultants.
- Students and educators.
- General public.

No programming knowledge or GitHub account shall
be required to use the contact card builder.

## 3. Distribution Requirements

CON-DST-001: Public access through static GitHub Pages hosting.

CON-DST-002: Downloadable application supporting offline use.

CON-DST-003: Editable HTML, CSS and JavaScript source code.

CON-DST-004: User-controlled customization and self-hosting.

CON-DST-005: Free distribution under the MIT License.

CON-DST-006: Preserve the existing personal contact page URL.

## 4. Functional Requirements

CON-FUN-001: Guided contact card creation interface.

CON-FUN-002: Personal and professional identity fields.

CON-FUN-003: Organization, title and department fields.

CON-FUN-004: Email, telephone and business address fields.

CON-FUN-005: Professional, social and custom website links.

CON-FUN-006: Optional biography and conference information.

CON-FUN-007: Optional profile photograph and organization logo.

CON-FUN-008: Individual contact-field sharing controls.

CON-FUN-009: Live contact card preview.

CON-FUN-010: Browser-local vCard QR code generation.

CON-FUN-011: Browser-local website URL QR code generation.

CON-FUN-012: Downloadable vCard contact file.

CON-FUN-013: PNG and SVG QR code exports.

CON-FUN-014: Editable standalone HTML contact card export.

CON-FUN-015: JSON profile import and export.

CON-FUN-016: Full-screen conference presentation mode.

CON-FUN-017: Printable professional contact cards (deferred beyond v1.0.0 as an additive enhancement).

CON-FUN-018: Clear and reset contact information.

CON-FUN-019: Explicit preview of selected information
before contact data is exported or shared.

CON-FUN-020: Clear feedback when contact information
exceeds supported QR encoding capacity.

Only essential identity information shall be required.
All other contact fields shall remain optional.

## 5. Security Requirements

CON-SEC-001: All contact data processing occurs locally.

CON-SEC-002: No application backend or database.

CON-SEC-003: No accounts or authentication requirements.

CON-SEC-004: No application-initiated transmission of
entered contact information to external services.

CON-SEC-005: No analytics, advertising or tracking.

CON-SEC-006: No automatic persistent contact-data storage.

CON-SEC-007: All QR generation occurs locally.

CON-SEC-008: No runtime dependencies loaded from
third-party CDNs.

CON-SEC-009: Treat all user-provided and imported
information as untrusted input.

CON-SEC-010: Users retain control of exported information.

CON-SEC-011: Security regression verification is required
before public release.

CON-SEC-012: Preserve existing personal contact page URLs.

CON-SEC-013: Prevent executable content, unsafe URL
schemes and injection through imported data and exports.

CON-SEC-014: Validate file types, image dimensions,
file sizes and imported profile structure.

CON-SEC-015: Pin dependencies and preserve applicable
third-party licensing requirements.

CON-SEC-016: Distinguish application privacy practices
from static hosting-provider logging.

CON-SEC-017: Do not automatically contact destinations
contained in user-provided links.

CON-SEC-018: Inform users that QR codes and exported
contact files contain readable information and are
not encrypted by default.

## 6. Theme Requirements

CON-THM-001: Four built-in theme presets:

- 4o11o Default.
- Professional Light.
- Professional Dark.
- Minimal Monochrome.

CON-THM-002: Immediate visual theme preview.

CON-THM-003: Custom hexadecimal accent colors.

CON-THM-004: Minimum 4.5:1 contrast for normal text.

CON-THM-005: No arbitrary CSS or JavaScript injection
through the guided builder.

CON-THM-006: Theme preferences included in profile exports.

CON-THM-007: Reset to default functionality.

CON-THM-008: Consistent exported contact card themes.

CON-THM-009: No network requests triggered by theme changes.

CON-THM-010: QR readability independent of theme selection.

CON-THM-011: Independently configurable builder and
contact card presentation themes.

QR codes shall use black modules on a white background
with a minimum four-module quiet zone.

## 7. Nonfunctional Requirements

CON-NFR-001: Responsive mobile-first interface.

CON-NFR-002: Keyboard-accessible controls.

CON-NFR-003: Semantic HTML and accessible form labels.

CON-NFR-004: Target WCAG 2.2 Level AA accessibility.

CON-NFR-005: Support modern desktop and mobile browsers.

CON-NFR-006: Correct UTF-8 encoding and vCard serialization.

CON-NFR-007: Independently verified QR decoding.

CON-NFR-008: Physical iOS and Android scanning verification.

CON-NFR-009: Deterministic artifact generation for
equivalent inputs and configuration.

CON-NFR-010: Automated unit and browser regression testing.

CON-NFR-011: Minimal dependencies and maintainable code.

CON-NFR-012: Offline operation without a local application
server or internet connection after download.

## 8. Release Boundaries

The following are deferred enhancements:

- Printable professional contact cards.
- Printable conference badge templates.
- Smartphone lock screen exports.
- Multiple-profile management interface.
- Installable progressive web application.

The following are explicitly outside the approved scope:

- Commercialization or subscriptions.
- Centralized contact information storage.
- Hosted user accounts.
- Server-side QR generation.
- Advertising and analytics.
- Automatically hosted personalized contact pages.
- Paid or account-dependent integrations.

## 9. Release Governance

All applicable requirements shall be mapped to
acceptance criteria and verification evidence.

No public release shall occur until required functional,
security, accessibility and compatibility verification
has been completed and accepted by the project owner.

The existing personal contact page shall remain available
throughout development.
