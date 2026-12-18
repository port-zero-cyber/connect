# 4o11o - Engineering Governance

## Project Identity

- Project: 4o11o
- Owner: Richard Kelly
- Tagline: Get my 411.
- Repository: port-zero-cyber/connect
- License: MIT
- Distribution: Free and open source

4o11o is an independent, noncommercial personal project.
It is not a product of either PORT::ZERO Cyber Solutions
or Faulty Logic Labs.

## Mandatory Architecture Boundaries

- Browser-only application.
- No application backend or database.
- No accounts, authentication or subscriptions.
- No advertising, analytics or monetization.
- No external transmission of entered contact information.
- No automatic persistent storage of contact information.
- No third-party QR generation services.
- No runtime dependencies loaded from external CDNs.
- Support local and offline application use.
- Preserve existing published personal contact page URLs.

Static hosting is permitted for application delivery.

## Security Requirements

- Apply security by design and privacy by default.
- Treat all user-provided and imported data as untrusted.
- Validate inputs and safely encode exported information.
- Prevent executable content and unsafe URL injection.
- Pin and verify third-party dependencies.
- Preserve applicable third-party license notices.
- Require security and functional regression verification.
- Never claim verification that has not been performed.

## Development Governance

- Follow the authoritative project documentation.
- Work within one approved engineering step at a time.
- Obtain owner approval before expanding scope.
- Preserve existing accepted functionality.
- Use isolated development branches.
- Review changes before committing.
- Execute applicable tests before publication.
- Document defects, limitations and verification evidence.
- Require explicit owner authorization for production release.

## Branding

- Official project name: 4o11o.
- Primary tagline: Get my 411.
- Functional tagline: Create. Scan. Share.
- Maintain independent project branding.
- Support interchangeable themes and custom accent colors.
- Preserve accessibility and QR scanning reliability.

## Data Ownership

Users retain control over their contact information,
generated QR codes and exported files.

The application shall not collect or retain user contact data.

## Licensing

The maintained project is free and noncommercial.

The MIT License governs distribution and modification
of the original application code, including permitted
third-party commercial use.
