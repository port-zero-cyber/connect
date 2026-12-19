# 4o11o - Third-Party Dependency Register

Target release: 1.0.0
Engineering checkpoint: Step 4.4
Applicable requirement: CON-SEC-015, CON-NFR-011
Applicable threat: THR-010
Applicable acceptance criterion: AC-003

## Nayuki QR Code Generator

- Version: 1.8.0
- Maintainer: Project Nayuki
- License: MIT
- Classification: Locally vendored runtime encoder
- Additional runtime dependencies: None
- Upstream: https://github.com/nayuki/QR-Code-generator
- Release: https://github.com/nayuki/QR-Code-generator/releases/tag/v1.8.0
- Release ID: 64596398
- Asset ID: 87944664
- Source commit: 720f62bddb7226106071d4728c292cb1df519ceb
- TypeScript source blob: 4a2d0acce5a24760245d43c1644a4e1993d70834
- Filename: qrcodegen-v1.8.0-es6.js
- Size: 45336 bytes
- SHA-256: 6a1116192ed1dd67fa1bf31e77f5817103d71c23bbac24c382e698b7668bdd01

Distribution path:
assets/vendor/qrcodegen-v1.8.0-es6.js

The original upstream MIT notice is retained within
the unmodified JavaScript release artifact.

Publisher digest unavailable. Independent compilation
using TypeScript 4.9.3 reconciled all source differences
to line endings, relocation of two identical constructors
and descriptive release header wording.

This establishes bounded source equivalence, not
cryptographic publisher authentication or byte-for-byte
reproduction of the original upstream release.

## jsQR

- Version: 1.4.0
- License: Apache-2.0
- Classification: Development-only independent decoder
- Additional package dependencies: None
- Upstream: https://github.com/cozmo/jsQR
- Registry: https://registry.npmjs.org/jsqr/1.4.0
- Archive: https://registry.npmjs.org/jsqr/-/jsqr-1.4.0.tgz
- Archive SHA-256: b5299b37917a1fe7a8cab9dd5cc6b8accf82663add80abe5bf7761a921cc6602
- Registry integrity: sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==
- JavaScript SHA-256: bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859
- License SHA-256: c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08

The upstream license is retained at:
docs/third-party/jsqr-1.4.0-LICENSE.txt

The decoder shall not be loaded by the production
application or included in its runtime distribution.

## Verification evidence

Steps 4.2 through 4.3C established:

- Exact acquisition fingerprints.
- jsQR registry SHA-512 integrity verification.
- Bounded Nayuki source reconciliation.
- Zero findings from the executed OSV queries.
- Zero corrected prohibited-API pattern matches.
- Successful JavaScript syntax verification.

These checks do not establish comprehensive security
certification or the absence of undisclosed vulnerabilities.

## Continuing integrity controls

Native regression shall verify the exact vendored
encoder bytes, installed decoder bytes, decoder
license and approved development dependency metadata.

The existing npm lockfile, installation safeguards,
security audit, ESLint and CI controls remain mandatory.

Vendored upstream code remains unmodified. Repository
attributes preserve its bytes and narrowly exclude
upstream end-of-line whitespace from Git whitespace
diagnostics for that file only. The original jsQR
license also retains its upstream trailing blank line
through a separate file-specific blank-at-eof exception.
All other repository whitespace checks remain unchanged.

TypeScript 4.9.3 was used temporarily for source
verification and is not a project dependency.

Dependency upgrades require renewed version, licensing,
integrity, advisory and regression verification.

Application integration and release acceptance remain
separately governed engineering checkpoints.
