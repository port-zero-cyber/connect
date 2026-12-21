# 4o11o - Profile Transaction Profile

Target release: 1.0.0
Implementation checkpoint: Step 5.8

## Ownership

FollowProfileTransaction captures a canonical private profile, prepares
one local candidate, cancels obsolete candidates and commits only the
exact prepared candidate with explicit confirmation.

The existing controllers own their own reversible restoration operations.
No public profile controls are introduced by this checkpoint.

## Preparation

Check filename, MIME type and size before reading. Accept .json with
application/json, text/plain or an empty MIME type; strict content
validation remains authoritative. Parse using FollowProfileCodec.
Decode and re-encode each imported image through the established local
image pipeline. No active state is changed during preparation.

New preparation supersedes prior preparation; source changes and page
exit cancel pending and prepared candidates. The future profile controls
must remain outside the editor panel to avoid treating profile file
selection as a draft edit. A superseded asynchronous result cannot commit.

## Restoration

Capture all rollback snapshots before application. Apply contact controls
and quiet canonical validation, disclosure checkboxes, prepared images
and validated appearance synchronously. Verify the resulting canonical
profile against the prepared profile before publishing any changes.

If a component fails, reverse applied operations, preserving raw invalid
editor inputs and theme input/error state. Do not clear file inputs,
refresh disclosure previews or invalidate artifacts during reversible
application. Do not commit while ordinary image processing is pending.

After verification, clear prior file inputs, invalidate existing public
artifact authorization, publish the normal contact-change event and reset
the artifact view. Even identical successful imports require new review.

An exceptional failure of rollback itself fails closed for artifacts and
requires a builder reset; it is not a successful transaction. Browser or
process failure during final publication cannot be made ACID-durable in
this memory-only application.

## Capture

Capture requires a valid canonical contact, not a populated display name.
Capture is unavailable during ordinary image processing. Preserve the
last applied valid theme, not unaccepted accent input. Link selections
are stored by canonical link index, independent of editor row gaps.

No backup files, URLs, authorizations or persistent state are created by
this transaction module. User-facing private export and import controls
remain Step 5.9. Independent full round-trip/security coverage remains
Step 5.10. No publication or deployment is authorized.
