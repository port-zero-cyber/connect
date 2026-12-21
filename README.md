# 4o11o

![4o11o orbital logo](assets/branding/4o11o-orbit-full.png)

**Get my 411.** | **Create. Scan. Share.**

**Your identity. Your information. Your control.**

4o11o (pronounced "Follow") is a free, open-source,
security-first landing-page, digital contact card and
QR code generator.

Create a professional identity page, choose what you
share, and keep control of your information.

No accounts. No subscriptions. No application backend.

## Release Status

**v1.0.0 — Public builder released December 21, 2026**

[Open the free 4o11o builder](https://port-zero-cyber.github.io/connect/create/).
The release passed 18/18 owner-accepted criteria, exact-commit
engineering CI (77 native and 321 browser tests), and production
functional and backward-compatibility verification.

The existing [personal contact page](https://port-zero-cyber.github.io/connect/)
remains unchanged. A Git tag, GitHub Release and downloadable offline
ZIP have not yet been published.

## What You Can Create

- Interactive professional landing pages.
- Digital contact cards with biography and clickable links.
- Contact QR codes using standards-based vCard information.
- Website QR codes pointing to a selected HTTPS address.
- Downloadable VCF contact files.
- Downloadable PNG and SVG QR images.
- Standalone, editable HTML landing pages.
- Private JSON profile backups and local imports.
- Customized themes and accent colors.
- Conference-friendly full-screen QR presentation.

Optional profile photographs and two organization logos are
supported, with individual sharing controls.

Printable professional contact cards are deferred beyond v1.0.0.

## Product Screenshots

### Guided landing-page builder

Create and customize a professional contact page using
the guided, browser-only interface.

![4o11o builder overview with orbital branding and five-step workflow](assets/screenshots/builder-overview.png)

### Live public-sharing preview

Preview the information selected for sharing before
generating a contact artifact or standalone HTML page.

The example identity shown below is fictional.

![4o11o contact editor alongside a populated public-sharing preview](assets/screenshots/live-sharing-preview.png)

## How 4o11o Works

### 1. Create

Enter your professional details, images, biography and links.
Choose which information may appear in shared artifacts.

Preview your landing page before exporting it.

### 2. Download

Download your standalone HTML page or the contact artifacts
you choose to generate.

Your exported landing page can be opened locally, edited,
or published on a static website you control.

### 3. Share

Choose the appropriate QR code:

- **Contact QR:** Encodes selected vCard contact details
  directly in the QR code.
- **Website QR:** Encodes one validated website URL.

To share your customized landing page through a QR code,
first publish its exported HTML on your own hosting service.
Then enter that public HTTPS URL in the builder.

4o11o does not host or upload your personal landing page.

## Run Locally

4o11o requires only a modern browser.

With a complete application source folder:

1. Keep `assets/`, `create/`, `about/` and `privacy/` together.
2. Open `create/index.html` in your browser.
3. Create your page and download the desired artifacts.

No Node.js installation, web server or internet connection
is required for normal local use.

An independently verified, 37-file offline ZIP candidate
has been prepared. It is not yet published.

A downloadable distribution, version tag and formal
[GitHub Release](https://github.com/port-zero-cyber/connect/releases)
remain subject to separate authorization. The public builder is live
at `/connect/create/`; `/connect/` remains the personal contact page.

## Privacy and Security

4o11o processes entered contact information locally in
the browser.

The application does not provide:

- User accounts or authentication.
- A backend contact database.
- Analytics, advertising or tracking.
- Automatic uploads of entered contact information.
- Automatic persistent browser contact storage.
- Third-party CDN runtime dependencies.

You decide what to include in shared artifacts.

**Important:** Exported pages, VCF files and QR payloads
can contain readable personal information. They are not
encrypted by default.

Private JSON backups may include additional information
that was not selected for public sharing. Protect them
accordingly.

Static hosting providers may independently log ordinary
website requests when you publish content.

See the [Privacy page](privacy/index.html) and
[Data Handling documentation](docs/DATA_HANDLING.md).

## Accessibility and Compatibility

The application is designed for modern desktop and mobile
browsers and supports keyboard navigation, responsive
layouts and configurable visual themes.

Chromium, Firefox and WebKit offline checks have passed.
Physical contact and website QR scanning has also been
verified locally.

All 18 project acceptance criteria have received owner approval.
Full WCAG 2.2 A/AA conformance is not established or claimed;
documented multilingual-content and accessibility-audit limitations remain.

## Open Source and Self-Hosting

4o11o is an independent, noncommercial open-source project.

You may inspect, modify, redistribute and self-host the
source code under the included MIT License.

Although the maintained project is noncommercial, the MIT
License permits commercial reuse of the licensed code.

The application uses HTML, CSS and JavaScript. Node.js,
npm, ESLint and Playwright are development tools only.

See the [About page](about/index.html) for additional
information.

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
