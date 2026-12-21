# 4o11o - Development Roadmap

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-18
Owner: Richard Kelly

## 1. Development Objective

Deliver a free, open-source, security-first digital
contact card and QR code generator.

All application functionality shall remain within
the approved browser-only architecture.

## 2. Engineering Methodology

- Requirements-driven development.
- Security by design and privacy by default.
- Bounded implementation steps.
- Automated regression verification.
- Documented acceptance evidence.
- Controlled source and release management.
- Explicit owner approval for scope changes.

Each implementation step shall identify applicable
requirements, threats and acceptance criteria.

## 3. Development Phases

### Phase 1 - Project Foundation

- Establish project identity and branding.
- Establish local development environment.
- Isolate development from production.
- Establish MIT licensing.
- Establish engineering governance.
- Document requirements and architecture.
- Establish threat model and data handling.
- Establish acceptance criteria and traceability.
- Establish development roadmap.
- Verify and commit documentation baseline.

Acceptance: Complete and internally consistent
authoritative project documentation.

### Phase 2 - Engineering Infrastructure

- Establish repository directory structure.
- Establish development-only Node.js tooling.
- Establish dependency governance.
- Configure linting and unit testing.
- Configure Playwright browser verification.
- Configure restricted GitHub Actions workflows.
- Establish synthetic test fixtures.
- Establish baseline regression verification.

Acceptance: Reproducible development environment
and verified automated testing infrastructure.

Applicable criteria: AC-003, AC-018.

### Phase 3 - Contact Card Builder

- Establish responsive application shell.
- Implement semantic and accessible contact forms.
- Implement validated contact model.
- Implement optional professional and social links.
- Implement contact-field sharing controls.
- Implement safe live preview.
- Implement local image processing.
- Implement interchangeable themes.
- Implement independently configurable card themes.

Acceptance: Validated and accessible contact
creation without network transmission or
application-managed persistent contact storage.

Applicable criteria: AC-004, AC-005, AC-006,
AC-013, AC-014, AC-015, AC-016.

### Phase 4 - Contact and QR Generation

- Implement standards-based vCard serialization.
- Establish local QR dependency and integrity controls.
- Implement direct contact QR generation.
- Implement validated website QR generation.
- Implement PNG and SVG QR exports.
- Implement downloadable VCF contact files.
- Implement payload capacity verification.
- Independently verify generated QR payloads.

Acceptance: Accurate and safely generated contact
artifacts with no silent information truncation.

Applicable criteria: AC-007, AC-008, AC-009,
AC-017.

### Phase 5 - Portability and Conference Features

- Implement script-free standalone HTML exports.
- Implement JSON profile import and export.
- Implement full-screen conference presentation.
- Establish downloadable offline distribution.
- Verify direct local filesystem operation.
- Verify physical iOS and Android compatibility.

Acceptance: User-controlled contact artifacts
and reliable offline and mobile operation.

Applicable criteria: AC-002, AC-010, AC-011,
AC-012, AC-017.

### Phase 6 - Integrated Release Verification

- Execute complete functional regression.
- Execute security negative-path verification.
- Verify data disclosure boundaries.
- Verify network and storage isolation.
- Verify accessibility and responsive behavior.
- Review dependencies and licensing.
- Verify production URL compatibility.
- Reconcile requirements traceability.
- Review residual risks and limitations.
- Complete owner acceptance.

Acceptance: All applicable AC-001 through AC-018
release criteria satisfied with supporting evidence.

### Phase 7 - Public Release

- Finalize README and user documentation.
- Publish accepted application distribution.
- Configure repository metadata.
- Verify existing personal contact page.
- Verify public builder availability.
- Verify downloadable release artifacts.
- Record version and release evidence.
- Integrate project into professional portfolio.

Acceptance: Explicit owner release authorization
and successful post-publication verification.

## 4. Deferred Enhancements

- Printable professional contact cards.
- Printable conference badge templates.
- Smartphone lock screen exports.
- Multiple-profile management interface.
- Installable progressive web application.

Deferred functionality requires separate
requirements and owner authorization.

## 5. Release Boundaries

No commercial features, application backend,
accounts, subscriptions, advertising, analytics
or centralized contact storage are permitted.

Development milestones do not independently
authorize production publication.

## 6. Project Status

Current phase: Phase 6 - Integrated Release Verification.

Phases 1 through 5 have reached local engineering implementation.
Printability is deferred beyond v1.0.0.

The release candidate passed 77/77 native and 315/315 browser
regression executions. GitHub Actions run #4 passed against
commit 64dc9f91c2ff143b5d955c81d8998ee204b4b6d9.

Three-browser offline HTML verification, representative
accessibility testing, physical QR scanning and dependency
security review have been completed locally.

Final regression and exact-commit CI are complete.
Offline application files match the verified commit.
Final distribution documentation, remaining acceptance
requirements and publication remain pending.

See PHASE_4_VERIFICATION.md for historical Phase 4 evidence.
No public release or deployment is authorized.
