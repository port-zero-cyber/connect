# 4o11o - Application Architecture

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-18
Owner: Richard Kelly

## 1. Architecture Principles

4o11o is a static, browser-only application.

All contact processing, validation, customization,
QR generation and artifact generation occur locally.

The application requires no backend, database,
authentication, subscription or external processing API.

## 2. Technology Architecture

- HTML5 for semantic application structure.
- CSS3 for responsive presentation and themes.
- JavaScript for application functionality.
- Locally bundled QR encoding dependency.
- Node.js and npm for development tooling only.
- ESLint for source quality verification.
- Playwright for browser regression verification.
- GitHub Actions for automated verification.
- GitHub Pages for static application delivery.

End users shall not require Node.js, npm,
a development environment or an application server.

## 3. Logical Application Components

### Contact Editor

Collects optional personal and professional information
through accessible and validated form controls.

### Contact Model

Maintains validated contact information and sharing
preferences in browser memory.

### Validation and Sanitization

Validates input types, lengths, structures,
URL schemes and imported file contents.

### Theme Controller

Manages presentation presets, custom accent colors
and accessibility contrast requirements.

### Preview Renderer

Safely renders contact information without
interpreting user-provided content as executable markup.

### Contact Serializer

Converts explicitly selected information into
standards-based vCard representations.

### QR Encoder

Generates contact and website QR codes locally.

### Artifact Generator

Produces user-controlled downloadable artifacts:

- VCF contact files.
- PNG QR images.
- SVG QR images.
- Standalone editable HTML contact cards.
- JSON contact profiles.
- Printable professional contact cards.

### Artifact Authorization and Lifecycle

The artifact controller binds explicit disclosure review
to the current artifact mode and exact selected payload.

The controller owns temporary artifact resources,
authorization invalidation and stale-result rejection.

The interface requires deliberate generation and download
actions. Relevant source changes, reset and page lifecycle
events invalidate previous artifact authorization.

The QR encoder, artifact generator and authorization
controller remain separate logical components.

See ARTIFACT_GENERATION_PROFILE.md and
PHASE_4_VERIFICATION.md for implementation evidence.

### Conference Presentation

Displays generated QR codes in a high-contrast,
full-screen presentation suitable for mobile devices.

## 4. Trust Boundaries

The browser is the application processing boundary.

All information originating from user input,
imported profiles, images and custom links is untrusted.

Validation shall occur before rendering,
serialization or artifact generation.

External websites shall not be contacted automatically
when their URLs are entered or previewed.

External navigation requires deliberate user action.

Exported artifacts represent an explicit transfer
of information outside the application boundary.

## 5. Local and Offline Operation

Downloaded application files shall operate without
an internet connection or local application server.

Runtime resources shall be bundled locally.

The architecture shall not depend on runtime fetch
requests, remote fonts, CDNs or service workers.

The offline distribution shall support direct browser
opening from the local filesystem.

Browser restrictions affecting local file execution
shall be addressed during implementation and testing.

## 6. Deployment Architecture

Existing production contact page:

/connect/

Public contact card builder:

/connect/create/

Project information:

/connect/about/

Privacy information:

/connect/privacy/

The existing personal contact page and its published
URL shall remain functional.

Development shall occur on isolated branches.

GitHub Pages publication requires explicit owner
authorization following release acceptance.

## 7. Security Architecture

- Safe DOM construction and context-specific encoding.
- Strict URL scheme validation.
- Structured profile import validation.
- Bounded image and file processing.
- No executable user-provided content.
- No arbitrary CSS injection through the builder.
- Locally bundled and integrity-verified dependencies.
- Restrictive Content Security Policy where supported.
- No automatic outbound contact-data requests.
- No application-managed persistent contact storage.

Standalone contact HTML exports shall contain no
application runtime scripts or automatic remote resources.

## 8. QR Architecture

Supported modes:

- Direct vCard contact information.
- Validated website URL.

QR generation shall use black modules on white,
with a minimum four-module quiet zone.

Oversized payloads shall be rejected with clear feedback.

No silent truncation of contact information is permitted.

QR compatibility requires independent decoding and
physical mobile-device verification.

## 9. Verification

Architecture requirements shall be mapped to
functional, security and compatibility acceptance tests.

No architectural control shall be represented as
verified until supporting evidence exists.
