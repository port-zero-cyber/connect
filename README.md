# 4o11o

**Get my 411.**

Create. Scan. Share.

Your identity. Your information. Your control.

## Overview

4o11o, pronounced Follow, is a free, open-source,
security-first digital contact card and QR code
generator designed to help individuals create,
customize and share their professional identities.

The numerals in 4o11o reference 411 information,
while the name encourages professional connections.

## Development Status

4o11o v1.0.0 is currently under development.

The development builder supports contact editing,
customization, contact and website QR generation,
and PNG, SVG and VCF downloads.

Phase 4 local engineering verification has passed.
The public builder has not been released.

This repository originally contained a static,
editable personal contact page. That page and its
existing published URL will remain supported
throughout development.

## Implemented and Planned Features

- Guided digital contact card creation.
- Personal and professional contact information.
- Professional and social media links.
- Optional photographs and organization logos.
- Individual contact-field sharing controls.
- Live contact card preview.
- Direct vCard contact QR codes.
- Website URL QR codes.
- Downloadable PNG and SVG QR images.
- Downloadable VCF contact files.
- Standalone editable HTML contact cards.
- JSON profile import and export.
- Interchangeable presentation themes.
- Custom accent colors.
- Full-screen conference presentation.
- Printable professional contact cards.
- Downloadable offline application.

## Intended Audience

4o11o is designed for cybersecurity professionals,
conference attendees, business professionals,
consultants, recruiters, job seekers, students
and anyone wishing to share contact information.

The completed builder will require no programming
knowledge or GitHub account.

## Security and Privacy

The approved architecture requires:

- Browser-local contact information processing.
- No application backend or database.
- No accounts or subscriptions.
- No analytics, advertising or tracking.
- No automatic persistent contact-data storage.
- No external contact-data processing services.
- No runtime dependencies from external CDNs.
- User-controlled information disclosure.
- Local QR generation and artifact exports.

These are design requirements, not claims of
completed security verification.

Exported contact information is not encrypted
by default. QR codes do not verify identity.

Static hosting providers may independently
retain ordinary request metadata.

## Technology

Planned application technologies:

- HTML5.
- CSS3.
- JavaScript.
- Locally bundled QR encoding dependency.

Development and verification technologies:

- Node.js.
- npm.
- ESLint.
- Playwright.
- GitHub Actions.

End users will not require development tooling
or an application server.

## Distribution

The completed project is intended to support:

- Free access through GitHub Pages.
- Downloadable offline operation.
- Editable source code.
- Independent customization and self-hosting.

Distribution does not require registration,
payment or subscription.

## Project Documentation

| Document | Purpose |
|---|---|
| [Engineering Governance](AGENTS.md) | Development rules and boundaries |
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Functional and nonfunctional requirements |
| [Architecture](docs/ARCHITECTURE.md) | Application architecture |
| [Data Handling](docs/DATA_HANDLING.md) | Privacy and information lifecycle |
| [Threat Model](docs/THREAT_MODEL.md) | Security threats and controls |
| [Security Policy](SECURITY.md) | Vulnerability reporting |
| [Acceptance Criteria](docs/ACCEPTANCE_CRITERIA.md) | Release verification requirements |
| [Requirements Traceability](docs/REQUIREMENTS_TRACEABILITY.md) | Requirements and threat mappings |
| [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md) | Engineering phases |
| [Brand Guidelines](docs/BRAND_GUIDELINES.md) | Branding and theme specifications |
| [Changelog](CHANGELOG.md) | Development and release history |
| [Phase 4 Verification](docs/PHASE_4_VERIFICATION.md) | QR and contact artifact engineering evidence |
| [Third-Party Dependencies](docs/THIRD_PARTY_DEPENDENCIES.md) | Dependency integrity and licensing |
| [License](LICENSE) | Open-source licensing |

## Contributing

Contributions should preserve the documented
architecture, privacy requirements and security
boundaries.

Proposed changes must align with the authoritative
project documentation and applicable acceptance
criteria.

Security concerns should be reported according
to the Security Policy.

## Project Ownership

Created and maintained by Richard Kelly.

4o11o is an independent, noncommercial,
personal open-source project.

It is not a commercial product of PORT::ZERO
Cyber Solutions or Faulty Logic Labs.

## License

MIT License.

The maintained project is free and noncommercial.
The MIT License permits third-party modification,
redistribution and commercial use of licensed code.

See LICENSE for the complete license terms.
