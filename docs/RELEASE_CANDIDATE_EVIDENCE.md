# 4o11o — Release Candidate Evidence Register

Target release: v1.0.0
Checkpoint: Step 5.23.11
Status: Public builder v1.0.0 live; 18 PASS / 0 PENDING; no tag or offline ZIP published.

## Governance

This register records owner-reported local verification results.
It does not replace authoritative acceptance criteria, exact-commit
CI evidence, independent review, or owner release authorization.

The original /connect/ page must remain unchanged.
Printability is deferred beyond v1.0.0.
Controlled public deployment was separately authorized and completed on December 21, 2026.

## Existing Engineering Evidence

- ESLint: PASS at Step 5.23.9.
- Native regression: 77/77 PASS.
- Complete browser regression: 306/306 PASS.
- Focused information-page browser tests: 9/9 PASS.
- Regression results precede later banner and documentation updates.
- Chromium, Firefox and WebKit offline loading: PASS.
- Three-browser offline HTML generation, download and rendering: PASS.
- Runtime HTTP(S) requests during those offline checks: 0 observed.
- Static builder resource references: 22 local, 0 missing, 0 external.
- Source API screening: no matches for checked network, storage or dynamic-script APIs.
- npm audit: 0 reported vulnerabilities.
- MIT project license and bundled QR dependency notice present.
- Representative contrast checks: 18/18 configurations PASS.
- Responsive viewport checks: 12/12 PASS.
- Structural accessibility inventory: 0 findings.
- Keyboard navigation UAT: user-confirmed PASS.
- Physical contact and website QR scanning: user-confirmed PASS.
- Device models and scanner applications were not recorded.
- About and Privacy pages: local browser and visual UAT PASS.
- Attribution opt-out: local preview and exported HTML UAT PASS.

## Acceptance Evidence Mapping

| Criterion | Historical pre-release evidence | Earlier open items (superseded) |
|---|---|---|
| AC-001 | Protected root verified; local routes tested | Production routes and backward compatibility pending |
| AC-002 | 37-file offline ZIP verified; 9/9 isolated browser smoke checks passed | Final release artifact and owner acceptance pending |
| AC-003 | MIT, pinning, integrity tests, npm audit | Final candidate reconciliation pending |
| AC-004 | Unit/browser tests; 12 viewport checks | Final candidate acceptance pending |
| AC-005 | Existing image processing and negative-path regression | Exact-candidate evidence mapping pending |
| AC-006 | Sharing, preview/export and attribution UAT | Final candidate acceptance pending |
| AC-007 | vCard serializer regression; contact QR UAT | Exact-candidate evidence mapping pending |
| AC-008 | URL validation regression; website QR UAT | Exact-candidate evidence mapping pending |
| AC-009 | Existing QR artifact and decoding regressions | Final candidate acceptance pending |
| AC-010 | Script-free HTML regression; offline render | Final candidate acceptance pending |
| AC-011 | JSON import/export and rollback regression | Final candidate acceptance pending |
| AC-012 | User-confirmed physical QR scanning | Conference presentation evidence reconciliation pending |
| AC-013 | Reset and artifact lifecycle regression | Final candidate acceptance pending |
| AC-014 | Source screening; offline network observation | Final security acceptance pending |
| AC-015 | Four themes and custom accent checks | Final candidate acceptance pending |
| AC-016 | Structure, keyboard, contrast, responsive checks | Remaining applicable WCAG checks pending |
| AC-017 | Existing deterministic artifact regression | Exact-candidate evidence mapping pending |
| AC-018 | Local regression results | Exact-commit CI and owner approval pending |

Historical pre-release snapshot; current formal acceptance is recorded in the final section.

## Offline Distribution Candidate — Step 5.23.13c

- Artifact: 4o11o-v1.0.0-offline-candidate.zip
- SHA256: 518A37C47E5FCB21022BB16DCD18487E66AD6D35F54B2EA047F4A7D9D9D09944
- Packaged files: 37/37 verified.
- Application files match the staged local candidate.
- Chromium: 3/3 offline page-load checks passed.
- Firefox: 3/3 offline page-load checks passed.
- WebKit: 3/3 offline page-load checks passed.
- All three pages loaded their bundled logo.
- No HTTP(S) requests or JavaScript runtime errors observed.
- This was an isolated offline smoke test, not a complete
  functional regression of the packaged application.
- Artifact remains local and unreleased.
- AC-002 formal status remains PENDING.
## Final Local Regression — Step 5.23.15

Status: Local engineering verification PASS.

- ESLint: PASS.
- Native regression: 77/77 PASS; 0 failures.
- Complete browser regression: 315/315 PASS.
- Browser engines: Chromium, Firefox and WebKit.
- The previous three theme regression failures were caused
  by obsolete wordmark test selectors after logo integration.
- Both obsolete assertions were updated to verify computed
  application accent colors.
- Focused theme regression: 6/6 PASS.
- Complete browser regression after correction: 315/315 PASS.
- No application source modifications were required to
  resolve the theme regression failures.
- Protected /connect/ page unchanged.
- Local staged candidate: 76 files at verification.
- Exact release-candidate commit: 64dc9f91c2ff143b5d955c81d8998ee204b4b6d9.
- Exact-commit CI: GitHub Actions run #4, SUCCESS.
- Formal AC-001 through AC-018 acceptance: pending.
- Public release and deployment: not authorized.

This evidence supersedes earlier local regression counts
for the current candidate. Prior results remain historical.
## Post-CI Acceptance Evidence - Step 5.23.23

Engineering verification:
- Exact release-candidate commit:
  64dc9f91c2ff143b5d955c81d8998ee204b4b6d9
- GitHub Actions engineering workflow run #4:
  https://github.com/port-zero-cyber/connect/actions/runs/50700355466
- CI conclusion: SUCCESS.
- Dependency audit, ESLint, native regression,
  three-browser regression and repository integrity: PASS.
- Local native regression: 77/77 PASS.
- Local browser regression: 315/315 PASS.

Offline distribution:
- Original candidate ZIP SHA256:
  518A37C47E5FCB21022BB16DCD18487E66AD6D35F54B2EA047F4A7D9D9D09944
- Archive files: 37.
- Repository files matching the exact commit: 35/35.
- Package-only documents inspected: 2.
- Content mismatches: 0.
- Reconciled offline distribution:
  4o11o-v1.0.0-offline-candidate-ci4.zip
- Reconciled SHA256:
  A0A02A2C90E6ACBB760F0E93A7674D82FC57AA489602B0DC8F2E1F8C3BD124AC
- Reconciled archive files: 37.
- Exact-commit application file matches: 35/35.
- START_HERE.txt updated to reflect successful CI run #4.
- THIRD_PARTY_NOTICES.txt unchanged.
- Original offline candidate preserved for audit evidence.
- Final distribution remains local and unreleased.
- Offline distribution publication remains unauthorized.

Physical-device evidence (owner-reported):
- iPhone 17 Pro, built-in Camera: contact scan/import PASS.
- Samsung Galaxy S26, built-in Camera:
  contact scan/import PASS.
- Full-screen conference QR scanning on both devices: PASS.
- Website QR scanning was previously reported PASS;
  device-specific evidence was not recorded.

Accessibility evidence:
- Preset text and control contrast tests: PASS.
- Effective checkbox label targets: 16/16 at least
  24 by 24 CSS pixels.
- Three undersized text links reviewed; no target-size
  defect identified in the tested layout.
- Keyboard navigation: 66 distinct tab stops.
- Two multiline-link center-point findings resolved by
  testing actual text regions: 18/18 samples clear each.
- Programmatic focus visibility: 66/66.
- Simulated 200% text resizing at 1280px and 320px:
  no detected clipping or horizontal overflow.
- Enhanced text spacing at 1280px and 320px:
  no detected clipping or horizontal overflow.
- Microsoft Edge with Windows Narrator: owner-reported
  manual UAT PASS for headings, labels, checkbox states,
  validation and status announcements.
- Diagnostic text-spacing styles used an isolated
  test-browser CSP bypass; application CSP was unchanged.
- These observations do not establish complete
  WCAG 2.2 AA conformance.

Governance:
- AC-001 through AC-018 remain formally PENDING.
- Final owner acceptance remains required.
- No merge, release, tag or deployment is authorized.
## Outstanding Release Activities

1. Complete formal AC-001 through AC-018 acceptance review.
2. Resolve or explicitly accept remaining applicable
   accessibility and other residual risks.
3. Reconcile START_HERE.txt and final offline ZIP checksum.
4. Obtain explicit owner authorization for release operations.
5. Verify published routes, builder and protected /connect/.
6. Verify final attribution destination and published QR.
## Conditional Pre-Release Acceptance Review - Step 5.23.26

Review basis:
- Authoritative AC-001 through AC-018 requirements.
- Requirements and threat traceability.
- Exact release-candidate commit:
  64dc9f91c2ff143b5d955c81d8998ee204b4b6d9.
- GitHub Actions workflow run #4: SUCCESS.
- Native regression: 77/77 PASS.
- Browser regression: 315/315 PASS.
- Offline distribution: 35/35 application files matched.
- Physical-device QR and Windows Narrator UAT.
- Focused accessibility and security verification.

Conditional assessment:

1. AC-002, AC-004 through AC-011, AC-013 through
   AC-015, and AC-017:
   Supporting engineering evidence is available.
   These 13 criteria are ready for individual owner
   acceptance review, not automatically accepted.

2. AC-003 - Dependency provenance:
   MIT licensing, pinned dependency integrity,
   source reconciliation and npm audit evidence
   are available. The QR library upstream release
   lacked a publisher-provided digest.
   Explicit residual-risk disposition is required.

   Owner residual-risk decision - December 20, 2026:
   ACCEPTED for v1.0.0.
   Scope: Absence of a publisher-issued cryptographic
   digest for the vendored Nayuki QR encoder v1.8.0.
   Existing source reconciliation, pinned SHA-256 integrity,
   licensing review, dependency tests and CI safeguards
   remain mandatory and unchanged.
   This decision does not establish upstream authenticity,
   waive other supply-chain controls or authorize future
   dependency substitutions.
   Reassess provenance when updating or replacing the
   bundled dependency.
   Formal AC-003 acceptance remains PENDING.
   No commit, release or deployment is authorized.
3. AC-012 - Physical interoperability:
   Owner-reported iPhone 17 Pro and Samsung Galaxy S26
   built-in Camera contact QR scanning/import: PASS.
   Full-screen conference contact QR scanning: PASS.
   Step 5.23.27 owner-reported physical-device verification:
   - iPhone 17 Pro built-in Camera: website QR PASS.
   - Samsung Galaxy S26 built-in Camera: website QR PASS.
   - Both recognized https://example.com/ correctly.
   - External website navigation was not required.
   Supported contact and URL QR physical-device scenarios
   now have PASS evidence on both platforms.
   Formal AC-012 owner acceptance remains PENDING.

4. AC-016 - Accessibility:
   Keyboard navigation, focus indicators, representative
   contrast checks, touch target inspection, simulated
   200% text sizing, enhanced text spacing and Windows
   Narrator manual UAT have supporting PASS results.
   The two multiline-link center-point findings were
   diagnostic false positives; actual text-region
   hit samples were unobstructed.
   Comprehensive WCAG 2.2 AA conformance has not
   been established. Remaining applicable criteria
   and residual risk require owner disposition.
   The isolated diagnostic CSP bypass did not modify
   the application's CSP.

   AC-016 owner residual-risk decision - December 20, 2026:
   ACCEPTED for v1.0.0.

   Accepted scope:
   The completed accessibility verification did not include
   a comprehensive independent WCAG 2.2 Level AA audit
   covering every applicable success criterion, supported
   browser and assistive-technology combination.

   Existing supporting evidence:
   - Representative text and control contrast: PASS.
   - Keyboard navigation and focus verification: PASS.
   - Effective checkbox target inspection: PASS.
   - Simulated 200% text resizing: PASS.
   - Enhanced text-spacing inspection: PASS.
   - Windows Narrator manual UAT: PASS.
   - Responsive viewport verification: PASS.

   Conditions:
   - Do not claim certified or complete WCAG 2.2 AA
     conformance based on the bounded verification.
   - Retain existing accessibility and security safeguards.
   - Evaluate and remediate identified accessibility defects.
   - Reassess when material interface changes occur.
   - Preserve applicable accessibility requirements.
   - Do not treat untested criteria as verified.

   This decision accepts the specified verification
   limitation, not known accessibility defects.
   Formal AC-016 acceptance remains PENDING.
   No release, commit or deployment is authorized.
   Native browser-zoom UAT - December 20, 2026:
   - Environment: Microsoft Edge on Windows.
   - Browser window approximately 1280 CSS pixels wide.
   - Native browser zoom: 400%.
   - Owner-reported result: PASS.
   - All nine builder sections inspected.
   - Form fields, buttons, sharing controls, previews
     and a validation message remained usable.
   - No horizontal page scrolling was required.
   - Vertical scrolling was permitted.
   - Zoom restored to 100% after inspection.
   - This is bounded evidence supporting SC 1.4.10
     Reflow, not a complete WCAG conformance audit.

   Remaining accessibility evidence limitation:
   - A complete criterion-by-criterion WCAG 2.2
     Level A and AA applicability and evidence
     inventory has not been established.
   - Existing verification and owner-approved
     residual-risk limitations remain documented.
   - AC-016 remains formally PENDING.
   - No claim of complete WCAG 2.2 AA conformance
     is authorized by this evidence.
5. AC-001 - Deployment and backward compatibility:
   The protected personal contact page matches the
   baseline. New public builder and information routes
   are not yet published on main.
   Published URL and backward compatibility verification
   remain required after separately authorized deployment.
   Any failure requires documented remediation.

6. AC-018 - Release governance:
   Exact-commit CI and engineering regression passed.
   Formal owner acceptance and separate production
   publication authorization remain outstanding.

Disposition:
- Conditional pre-release engineering review complete.
- No criterion is formally accepted by this review.
- AC-001 through AC-018 remain PENDING.
- No residual risk is accepted by implication.
- No production release, deployment, merge, tag,
  GitHub Release or repository metadata update authorized.
- Documentation edits staged after CI run #4 are not
  represented as tested by that run.
- Any subsequent documentation commit requires its
  own controlled verification and authorization.
## AC16-001 Input Purpose Verification - December 20, 2026

- Baseline: b1099a502e2ef0f75f71d15b6adde1f39a5eeb22.
- Eleven approved standardized input-purpose attributes
  implemented locally in create/index.html.
- Focused Playwright regression added:
  tests/browser/input-purpose.spec.mjs.
- ESLint: PASS.
- Focused Chromium, Firefox and WebKit regression:
  33/33 PASS.
- Explicit disclosure, validation, reset and network
  safeguards verified by focused regression.
- Native Microsoft Edge autofill UAT: NOT OFFERED.
- Native autofill behavior therefore remains unverified;
  this is not a failed accessibility test.
- Browser-managed autofill remains outside application
  storage and retention controls.
- Complete WCAG 2.2 Level A/AA conformance has not
  been established.
- AC-016 remains PENDING.
- Changes remain local and uncommitted.

## Generated HTML Accessibility UAT - December 20, 2026

- Environment: downloaded standalone HTML in
  Microsoft Edge on Windows.
- Test data: synthetic contact and website link.
- Keyboard navigation and visible focus: PASS.
- Windows Narrator heading/link announcements: PASS.
- Native browser zoom at 200%: PASS.
- Result: owner-reported PASS.
- No accessibility defect reported in this UAT.
- This bounded UAT does not establish complete
  WCAG 2.2 Level A/AA conformance.
- AC-016 remains PENDING.

## Formal Acceptance Decision - Step 5.23.30

Owner decision: APPROVED, December 20, 2026.

Formal PASS:
- AC-002 through AC-015.
- AC-017.

Formal PENDING:
- AC-001: Published-route and backward compatibility verification.
- AC-016: Remaining applicable accessibility verification
  and formal criterion disposition.
- AC-018: Final release governance and owner approval.

The owner accepted the documented, bounded AC-003
dependency-provenance residual risk and the AC-016
accessibility-verification residual risk separately.

Risk acceptance does not waive other security or
accessibility requirements.

AC-012 physical-device evidence includes contact and
URL QR verification on iPhone 17 Pro and Samsung Galaxy S26.

This current decision supersedes earlier historical
PENDING counts without altering historical evidence.

No production release, merge, tag, GitHub Release,
repository metadata change or deployment is authorized.
## Focused Accessibility Reconciliation - December 21, 2026

- Step 5.23.38c1: focused accessibility verification PASS.
- WCAG 2.4.11: 77 focus targets inspected.
- WCAG 2.5.3: 10 representative labels checked.
- Validation messages: 4/4 captured and associated.
- Unexpected HTTP(S) requests: zero observed.
- Step 5.23.38d1-R: error guidance improved.
- Email and telephone validation rules unchanged.
- Native regression: 10/10 PASS.
- Chromium, Firefox, WebKit: 9/9 PASS.
- Focused ESLint: PASS.
- Owner-reported local verification.
- Existing accessibility UAT evidence retained.
- Five-file local working-tree inventory preserved.
- Complete WCAG 2.2 A/AA conformance not established.
- Existing owner-approved audit limitation retained.
- AC-016 remains formally PENDING.
- No staging, commit, push, merge or deployment.

## Step 5.23.38j - Image-Dimension Accessibility Evidence

Date: December 21, 2026
Verification: Owner-reported local execution.

- WCAG 2.2 SC 3.3.3: targeted image-dimension guidance improved.
- Message identifies permitted dimensions and pixel-count limits.
- Maximum dimension remains 4,096 pixels per side.
- Maximum total pixel count remains 12,000,000.
- No image-processing or validation-rule changes.
- Chromium: 4/4 PASS.
- Firefox: 4/4 PASS.
- WebKit: 4/4 PASS.
- Total focused browser regression: 12/12 PASS.
- Focused ESLint: PASS.
- Seven-file working-tree inventory verified.
- Existing accessibility evidence remains applicable.
- Complete WCAG 2.2 A/AA conformance not established.
- Previously accepted audit limitation remains documented.
- AC-016 remains formally PENDING.
- No staging, commit, push, merge, release or deployment.

## Step 5.23.39b - Full Local Release Candidate Verification

Date: December 21, 2026
Starting commit: b1099a502e2ef0f75f71d15b6adde1f39a5eeb22
Verification: Owner-reported complete local execution.

- Full ESLint: PASS.
- Native unit tests: 77/77 PASS.
- Chromium: 107/107 PASS.
- Firefox: 107/107 PASS.
- WebKit: 107/107 PASS.
- Total browser tests: 321/321 PASS.
- Seven-file SHA256 verification: PASS.
- Protected root index.html unchanged.
- AC-001 remains PENDING.
- AC-016 remains PENDING.
- AC-018 awaits exact-commit CI and owner acceptance.
- No Production deployment authorized.

## Step 5.23.39e - Formal AC-016 Owner Acceptance

Date: December 21, 2026
Candidate SHA: ef21f0a52dd89d781e22002bfb8638f714f094c5
Owner decision: AC-016 formally ACCEPTED for v1.0.0.

- Complete local regression: 77/77 native and 321/321 browser PASS.
- GitHub Actions engineering CI #6: SUCCESS.
- Final manual accessibility UAT: 4/4 checks PASS.
- Existing accessibility and security safeguards retained.
- Previously documented accessibility-audit limitations accepted.
- Full WCAG 2.2 A/AA conformance is NOT established or claimed.
- Multilingual-content limitations remain documented.
- Known accessibility defects are not waived by this acceptance.
- AC-016 status: PASS by explicit owner disposition.
- Formal acceptance: 16 PASS; 2 PENDING.
- AC-001 and AC-018 remain PENDING.
- No merge, release, publication or deployment authorized.

## Step 5.23.39l - v1.0.0 Public Builder Acceptance and Closure

Date: December 21, 2026
Production source candidate: bf4401512eb9b49efc1ca45846a7d4200c82c1a0
Owner decisions: AC-018 and AC-001 formally ACCEPTED; controlled
production publication and this release-record update authorized.

- Engineering CI #7 (run 50825244553): SUCCESS on the exact
  source commit; npm audit, ESLint, 77/77 native and 321/321
  Chromium/Firefox/WebKit regression executions passed.
- Main fast-forwarded from 7f081d985fc3661f053454112af6828d3f52f095
  to bf4401512eb9b49efc1ca45846a7d4200c82c1a0; no forced update.
- Pages deployment #50827279854: build, deployment and status
  reporting SUCCESS for the exact production candidate.
- Public /connect/, /connect/create/, /connect/about/ and
  /connect/privacy/ all returned HTTP 200 with correct identities.
- Essential CSS, JavaScript and branding assets returned HTTP 200.
- Protected root index.html retained its original blob SHA
  ae2e41a366e01ea0aa090ad67edd0c87a2954f70.
- Live synthetic-contact entry, public preview, downloaded
  script-free standalone HTML rendering with clickable links, and
  independently decoded landing-page QR: PASS.
- Original personal contact page and all four unchanged literal
  external link href attributes: PASS.
- No unexpected external browser requests or script errors
  observed in the accepted bounded browser checks.
- Earlier smoke-test failures were harness-only issues:
  an extensionless temporary download path and normalized-versus-
  literal URL comparison. Corrected checks passed; no source change.
- Third-party linked website availability was not independently tested.
- Formal v1.0.0 acceptance: 18 PASS / 0 PENDING.
- Full WCAG 2.2 A/AA conformance is NOT established or claimed.
  Previously documented multilingual-content/audit limitations and
  residual-risk boundaries remain. Printability remains deferred.
- No Git tag, GitHub Release or final offline ZIP has been
  authorized, published or distributed by this closure.

## Release Boundary

The owner separately authorized live builder deployment and this
six-document documentation update. A version tag, GitHub Release,
offline ZIP distribution, repository rename or unrelated application
changes require separate approval.