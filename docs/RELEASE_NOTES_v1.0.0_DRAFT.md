# 4o11o v1.0.0 — Create. Scan. Share.

**Public builder released December 21, 2026.**

No GitHub Release, version tag or offline ZIP is published yet.
The historical draft filename is retained for traceability.

4o11o is a free, open-source, browser-only digital
contact card, landing-page and QR code generator.

Create your professional identity page, choose what
you share, and download your information without
creating an account.

## Features

- Guided landing-page and digital contact card builder.
- Contact details, biography and clickable professional links.
- Optional profile photograph and two organization logos.
- Individual information-sharing controls.
- Live public-sharing preview.
- Standalone editable HTML landing-page downloads.
- Direct vCard contact QR codes.
- Website and published landing-page URL QR codes.
- Downloadable VCF contact files.
- PNG and SVG QR exports.
- Private JSON profile backup and import.
- Four visual themes and custom accent colors.
- Conference-friendly QR presentation.
- Optional 4o11o attribution.
- About and Privacy information pages.

## Offline Operation

The application can run locally from an extracted folder
without an account, backend, web server or internet connection.

A downloadable offline ZIP candidate has been created and
verified with isolated Chromium, Firefox and WebKit checks.

The final distribution must be reconciled against the
accepted release commit before publication.

## Privacy

Contact information is processed locally in the browser.

The application has no contact-data backend, user accounts,
analytics, advertising or automatic contact-data uploads.

You control which information is exported or published.

Exported QR codes, contact files and HTML pages may contain
readable, unencrypted personal information.

Private JSON backups may contain fields not selected for
public sharing. Store those backups securely.

External hosting providers may independently record ordinary
website request metadata.

## Getting Started

1. Open https://port-zero-cyber.github.io/connect/create/ or open
   create/index.html within a complete offline source folder.
2. Enter and customize your professional information.
3. Review and preview only information selected for sharing.
4. Download your HTML page or desired QR/contact artifacts.
5. Optionally publish your page on a static host you control.
6. Generate a landing-page URL QR using that published HTTPS address.

The application never publishes your landing page automatically.

## Compatibility and Limitations

- Modern desktop and mobile browsers are targeted.
- Physical contact and website QR scanning has been tested.
- Printable professional contact cards are deferred.
- Full WCAG 2.2 A/AA conformance is not established or claimed;
  documented accessibility and multilingual-content limitations remain.
- QR codes do not authenticate a person's identity.
- Generated website QR codes require a valid destination URL.
- Offline editing does not automatically make a page public.

## Open Source

License: MIT.

The maintained 4o11o project is independent,
free and noncommercial.

The MIT License permits reuse, modification and
redistribution under its terms, including commercial reuse.

Source: https://github.com/port-zero-cyber/connect

The existing /connect/ personal contact page is preserved.

## Release Verification - Public Builder Accepted

- Production source candidate: bf4401512eb9b49efc1ca45846a7d4200c82c1a0.
- Engineering CI #7: SUCCESS (run 50825244553).
- Regression: 77/77 native and 321/321 cross-browser PASS.
- GitHub Pages deployment #50827279854: SUCCESS.
- Public HTTP routes, live HTML generation, QR decoding and
  existing contact page backward compatibility: PASS.
- AC-001 through AC-018 formally owner-accepted: 18 PASS / 0 PENDING.
- Original personal contact page /connect/ preserved.
- Offline ZIP publication requires final package reconciliation
  and separately authorized release distribution.
- No tag, GitHub Release or offline ZIP is authorized by these notes.