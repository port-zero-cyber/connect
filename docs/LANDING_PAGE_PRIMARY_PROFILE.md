# 4o11o â€” Landing Page First: Initial Visual Refinement

Status: Owner-approved product direction; incremental engineering implementation.

## Primary purpose

4o11o should let a nontechnical person create an interactive, mobile-friendly landing page like the original personal contact HTML: optional photo/logo, selected biography and details, and large labeled hyperlink cards. The builder and standalone page remain free, MIT licensed, editable, browser-local, and independently hostable.

## Scope of this bounded step

- Retain the private draft preview as informational text.
- In the selected/public preview, display explicitly shared website links as labeled, clickable buttons instead of raw URL text.
- Validate destinations through the existing canonical contact model, use text-only DOM construction, target=_blank and rel=noopener noreferrer.
- Keep unselected links absent; preserve existing sharing, image, theme and QR logic.
- Do not navigate to link targets until a person explicitly clicks.
- Preserve the current standalone HTML card export; do not revise its serializer here.

## End-to-end workflow and unavoidable publishing boundary

1. User enters and selects the content to share.
2. User sees a preview resembling the public landing page and downloads a standalone HTML contact card.
3. User chooses where to host the HTML page (e.g. GitHub Pages); 4o11o does not host, upload or publish it automatically.
4. User supplies the publicly accessible HTTPS page URL to generate a **landing page QR**, which encodes that URL only. A QR cannot embed the entire HTML page and images; a local file:// path is not remotely accessible to scanners.
5. Contact/vCard QR and one-website QR remain optional alternative artifacts.

The new dedicated published-page URL entry and QR workflow is **not implemented by this step**. It must be built and independently verified as a subsequent bounded step, ensuring exact-URL review/acknowledgment, no automatic network requests, fail-closed invalidation and retention controls.

## Verification

Tests use synthetic contact information, file:// application loading, no network requests and the existing Playwright three-browser matrix. No runtime dependencies or production deployment are added.
