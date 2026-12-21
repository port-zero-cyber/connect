# 4o11o â€” Landing Page Export / Preview Parity

Phase 5 Â· Step 5.15B Â· Test-only acceptance checkpoint

## Product behavior

The primary 4o11o output is a user-owned, portable HTML landing page with a selected biography, professional details, processed images and labeled, clickable website cards. A person may publish it to their chosen static host and independently create a QR linking to the public URL. The full page itself is not encoded in the QR.

## Verification scope

Actual exported `4o11o-contact.html` is opened from `file://` in Chromium, Firefox and WebKit after the exact existing disclosure review and acknowledgment. Synthetic data asserts that the exported page contains selected name, biography, image bytes and labeled clickable links, while excluding unselected organization and link data. Another test checks mobile viewport behavior, a selected theme, touch-sized links, script-free and self-contained output, and absence of automatic HTTP(S) traffic.

The source contract and artifact controller are not changed. Existing HTML, disclosure, preview and first-user regressions are also executed. No persistent storage, backend, remote resources, account, paid feature, QR encoder modification, commit, push or deployment is authorized.

## Limitations

This is behavioral and semantic parity verification, not a claim of pixel-identical screenshots. Human visual acceptance of the real downloaded HTML page on a physical device remains required. If tests expose mismatches, resolve them in a separately reviewed bounded implementation rather than altering acceptance tests to conceal discrepancies.

## Step 5.15C â€” Mobile link-card remediation

The initial independent three-browser run passed 51 of 54 executions.
The single repeated mobile assertion failed in Chromium, Firefox and WebKit:
the export's inline website hyperlink measured approximately 146 pixels
rather than the required minimum 200 pixels. This was a serializer layout
mismatch, not a QR encoding or disclosure failure.

The remediation replaces the inline hyperlink and separately displayed
raw destination with a full-width, labeled, keyboard-accessible website
card in the standalone HTML. The validated href, link text escaping,
source-free publication, selected-only content, theme values, CSP and
artifact controller are preserved. The mobile width assertion remains
unchanged; an additional assertion rejects visible raw URL labels.

Verification must pass before this remediation is accepted.

## Step 5.18.4 â€” Visual alignment and artifact-specific language

The downloadable standalone HTML centers the selected identity heading and
photograph/logo grouping to match the public sharing preview. The biography
and labeled website cards retain their independent reading and interaction
layout. These are presentation-only style changes to the generated script-free
HTML; the existing CSP, self-contained images, selected content, hyperlink
attributes, serializer validation and byte-authorization boundaries remain.

The interface identifies its primary output as a landing page and uses a
mode-specific informational note for HTML, published-page QR, contact QR,
website QR and VCF. The reviewed included/excluded evidence, controls and
explicit acknowledgment are unchanged. Existing browser regression cases
verify exported alignment and review copy. No automatic sharing or publishing.
