# 4o11o â€” Primary Landing Page Visual Hierarchy

Step 5.17D.1 Â· HTML default and public preview priority

The standalone HTML landing page is the default artifact type. Choosing
another artifact type is an intentional user action. Reset returns the
builder to HTML while revoking all previous review/authorization grants.

The public-sharing preview is presented before a collapsed optional
private-draft preview. The public preview continues to show only selected
information; the private preview retains complete validated draft details
without creating a second model or changing data-selection behavior.

This checkpoint changes interface order/defaults and test setup only.
It does not introduce a hosting service, data retention, backend, remote
QR generation, automatic publication, new disclosure defaults, new
artifact serializer, or additional dependencies. Advanced-tool collapse
and page-length refinement are deferred to Step 5.17D.2.

Verification: ESLint, 72 native tests, three-browser bounded regression,
no unintended HTTP requests, no staged changes outside approved scope,
root published index protected, no commit/push/deployment.