# 4o11o - Changelog

This document records notable project changes,
engineering milestones and public releases.

Version numbering follows Semantic Versioning
for published application releases.

## v1.0.0 — December 21, 2026 (Public Builder)

### Project Foundation

- Established the 4o11o project identity.
- Approved independent project branding.
- Established the MIT License.
- Established engineering governance.
- Defined authoritative product requirements.
- Defined browser-only application architecture.
- Defined information lifecycle and privacy requirements.
- Established the application threat model.
- Established the security and vulnerability reporting policy.
- Defined release acceptance criteria.
- Established requirements and threat traceability.
- Established the seven-phase development roadmap.
- Documented four interchangeable theme presets.
- Established public-facing project documentation.

### Security

- Defined local-only contact information processing.
- Defined network and persistent-storage restrictions.
- Defined input validation and artifact security requirements.
- Defined dependency and release governance.
- Established mandatory security regression requirements.

### Compatibility

- Existing personal contact page preserved.
- Existing repository name preserved.
- Existing published contact URL preserved.

### Phase 5 Local Candidate

- Implemented standalone editable HTML landing pages.
- Added independent sharing controls for photographs and two organization logos.
- Added user-controlled landing-page URL QR generation.
- Implemented private JSON profile backup and import.
- Added optional linked landing-page attribution.
- Added public About and Privacy information pages.
- Verified offline HTML generation and rendering across three browsers.
- Completed physical contact and website QR scanning UAT.
- Deferred printability beyond v1.0.0.
- Preserved the original /connect/ contact page.

### Verification

- 67 product requirements defined.
- 14 threats identified.
- 18 acceptance criteria groups defined.
- Established engineering infrastructure and automated CI.
- Implemented validated contact creation and customization.
- Implemented disclosure-filtered contact previews.
- Implemented local contact and website QR generation.
- Implemented PNG, SVG and VCF downloads.
- Implemented payload-bound artifact authorization.
- Historical Phase 4 verification: 46 native and 120 browser executions.
- Phase 5 local candidate: 77 native and 306 browser executions before the latest documentation and banner updates.
- Final regression: 77 native and 321 browser checks PASS.
- Exact-commit engineering CI #7: SUCCESS (bf4401512eb9).
- GitHub Pages deployment: SUCCESS (run 50827279854).
- Live builder, HTML export, QR decoding and legacy page checks: PASS.
- Formal release acceptance: AC-001 through AC-018 PASS (18/18).

The public builder launched at `/connect/create/` December 21, 2026;
the original `/connect/` page was preserved.
No tag, GitHub Release or offline ZIP has yet been published.
Full WCAG 2.2 A/AA conformance is not claimed; printing is deferred.
