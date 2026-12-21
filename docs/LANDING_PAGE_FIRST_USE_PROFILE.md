# 4o11o â€” Landing-Page-First Guided Workflow

Phase 5 Â· Step 5.17B Â· Bounded navigation-only UX candidate

## Product intent

The original GitHub Pages contact landing page is the primary product reference.
A first-time user should be able to create a mobile-friendly personal page with
selected images, biography, professional details and labeled hyperlink cards,
without writing HTML. The product remains entirely free, MIT licensed,
local-first, browser-only, downloadable and self-hostable.

## Guided steps

1. Create the page in the existing contact editor; unselected fields remain private.
2. Preview the existing public-sharing projection; the private draft is distinct.
3. Download the reviewed standalone HTML using the existing HTML artifact mode.
4. Publish the HTML manually at a user-controlled static host; only chosen public
   content should be published. GitHub Pages is an example, not a requirement.
5. Generate a Landing Page QR from the published HTTPS address; this QR contains
   the URL alone, not the page contents. Users can generate it later without a
   contact intake or hosting integration.

Navigation links may select the existing HTML or landing QR artifact mode.
Such mode changes revoke previous artifact authorization, exactly as ordinary
mode changes do. Navigation never selects disclosure checkboxes, enters data,
approves a review, creates an artifact, uploads content or accesses a website.

## Publishing and privacy boundary

4o11o never creates repositories, uploads files, checks reachability, logs
user content, or automatically publishes anything. The user must rename or
place the exported HTML appropriately for their host, publish it themselves,
and inspect the resulting public HTTPS page before generating its QR. A static
host may have its own account requirements and traffic logs. Republish the HTML
when content changes; the same QR continues to work if the published URL
remains constant.

## Existing capabilities retained

Contact/website QR, VCF, JSON private profile, conference display, all themes,
processed images, disclosure review and explicit approval, reset, offline use,
existing test fixtures and the protected original production landing page.
Printing and deployment are outside this step.

## Acceptance

Exact 42-file staged baseline, no untracked/unstaged content, strict source
match, 72 native tests, ESLint, bounded three-browser tests, review/approval
and no-network assertions, unchanged unrelated staged blobs, no commit/push/
deployment. Physical mobile and first-time-user usability remain separate.
