# 4o11o - Independent Conference Presentation Regression

Target release: 1.0.0
Checkpoint: Step 5.13

## Scope

The conference presentation implementation is unchanged in this checkpoint.
All tests operate against the real browser-only `create/index.html` entrypoint
under the existing CSP and offline Playwright configuration.

Independent browser scenarios:

1. Public QR presentation cannot be entered before authorized generation,
   and VCF artifacts do not grant conference presentation rights.
2. Simulated native Fullscreen API entry, explicit exit, browser exit,
   focus restoration and fullscreen-event state cleanup.
3. A late asynchronous fullscreen rejection cannot reopen or alter a
   presentation invalidated by a contact edit.
4. A denied Fullscreen API retains an accessible native dialog with
   keyboard exit and mobile viewport containment.
5. Contact QR displayed pixels match the already-authorized preview,
   preserve black/white opacity and the entire four-module quiet zone,
   decode to exact reviewed content and exclude a private sentinel.
6. Website QR decodes to exactly the selected canonical destination;
   a change of mode revokes conference presentation.

All scenarios execute in Chromium, Firefox and WebKit. Network requests,
page errors, cookies and application-managed storage writes are monitored.

The simulated Fullscreen API exercises application lifecycle transitions,
not native operating-system fullscreen behavior. Genuine native browser
fullscreen, physical device QR scanning and full application regression
remain separate acceptance activities.

## Engineering boundaries

- Step 5.13A adds only a bounded modal Tab/Shift+Tab focus-containment correction; no dependencies or CSP exceptions.
- No changes to QR encoding, disclosure or artifact authorization.
- No source edits outside this independent test and verification profile.
- Previously staged artifacts remain byte-for-byte unchanged.
- No commit, push, deployment or Production activation.
