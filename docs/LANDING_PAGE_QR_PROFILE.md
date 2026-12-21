# 4o11o â€” Landing Page QR Profile

Phase 5 Â· Step 5.16B Â· Browser-local implementation candidate

## Purpose

The primary product is a self-contained, user-editable landing-page HTML file. After the user independently publishes that HTML file to GitHub Pages or another host, they may enter the published HTTPS page URL and generate a QR code opening that page. The QR contains the page URL **only**; it cannot embed the HTML page or image bytes. It does not publish or upload anything. Users may return and generate a QR without reentering contact details.

## Security and privacy contract

- The published page URL is separate from social and website links in the contact card; no synthetic social link is added.
- Browser-local QR encoding uses the existing vendored encoder, PNG/SVG renderer, review/acknowledgment, capacity limits, and invalidation controls.
- The URL is validated as HTTPS and canonicalized before review/encoding; unsafe schemes, credentials, malformed URLs and loopback/localhost are rejected.
- Review identifies the exact URL encoded and explains that selected contact information, images, and page markup are not in the QR.
- Editing the URL after review, switching modes or resetting revokes authorizations and prior artifact object URLs.
- Neither validation nor QR generation makes outbound network requests; 4o11o does not verify that the page is reachable. A public hosting provider may log visits from QR scanners and host the information the user publishes.
- No application-managed persistent storage, accounts, auto-publication, upload, external QR service, analytics, paid feature or third-party code is introduced.

## Test evidence required

ESLint; 72 existing native tests; three-browser tests of URL-only QR independent decoding, explicit acknowledgment, invalid input rejection, mode/reset revocation, no HTTP(S) requests and no browser errors; existing HTML preview/export, contact and website QR regressions. The current root `index.html` remains protected and no commit, push or deployment is authorized.

## Remaining product work

Prioritize the landing-page-first UX and user-friendly manual publishing instructions. Physical iOS and Android QR scanning and published-page testing remain separately required. Preserve the existing alternate contact/website QR and VCF exports.
