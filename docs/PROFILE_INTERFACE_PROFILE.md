# 4o11o - Private Profile Interface

Target release: 1.0.0
Implementation checkpoint: Step 5.9

## Private backup boundary

The profile interface is outside the contact editor panel and separate
from public QR, VCF and HTML artifact authorization. Its private review
lists complete canonical information, link selections, image previews
and appearance preferences. Nothing is sent to a server.

Export requires a valid canonical draft, review of its complete profile,
and explicit acknowledgment that the backup is unencrypted and may
include private information. Unfinished valid drafts are supported.
A fresh canonical serialization must equal the exact reviewed payload
before creating an application/json UTF-8 Blob. The suggested filename
is 4o11o-profile.json. Each download requires a fresh review. A single
temporary object URL is retained briefly for browser download initiation,
then revoked; source changes and pagehide also revoke it.

## Import boundary

A local file is prepared through FollowProfileTransaction. The review
shows only the exact prepared candidate. No active state changes until
the user explicitly selects replacement. Cancel, rejected input and
superseded candidates leave the active draft unchanged. Source edits,
reset and pagehide discard pending or reviewed candidates. An asynchronous
completion from an obsolete attempt cannot restore the review. On success
existing public artifact authorization is revoked and fresh review is
required. Previously downloaded files remain under user control.

The interface uses textContent and bounded prepared PNG data URIs, never
interprets imported markup or makes external requests. No storage or
runtime dependencies are added. No CSP or existing artifact controller
changes are required. Profile data is not kept in a URL or query string.

The UI reports that download initiation was requested, not that the
browser saved a file. Exceptional restoration errors advise checking
current state; rollback failure requires reset. Exact integrated file
round-trip and expanded negative tests remain Step 5.10.
