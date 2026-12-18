# 4o11o - Data Handling and Privacy

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-18
Owner: Richard Kelly

## 1. Privacy Principles

Your identity. Your information. Your control.

4o11o does not operate a contact information collection,
storage, analytics or processing service.

Contact information is processed locally in the browser.

## 2. Information Categories

User-provided information may include:

- Personal and professional identity.
- Organization and employment information.
- Email addresses and telephone numbers.
- Business addresses.
- Professional and social media links.
- Biographies and conference information.
- Profile photographs and organization logos.
- Theme and presentation preferences.

Only essential identity information is required.

All other information remains optional.

## 3. Information Lifecycle

### Collection

Information is entered directly by the user
or imported from a user-controlled profile file.

### Validation

Information is validated before use.

Imported data is never implicitly trusted.

### Processing

Validated information is maintained in browser memory.

Preview, serialization and QR generation occur locally.

### Selection

Users explicitly select the contact fields
they intend to disclose.

### Export

Users review selected information before generating
contact-sharing artifacts.

Profile backups shall be clearly distinguished from
public-sharing artifacts and may contain private fields.

### Retention

The application shall not persist contact information
using localStorage, sessionStorage, IndexedDB,
cookies or application-managed caches.

Reset shall clear application-managed contact state,
previews and generated artifacts.

Temporary object URLs shall be revoked when no
longer required.

Browser-managed memory, history, autofill and operating
system behavior remain outside application control.

## 4. Exported Information

Generated files are controlled by the user.

Exported contact information is not encrypted by default.

Anyone receiving an exported contact file or scanning
a contact QR code may access its disclosed information.

Users are responsible for the storage, publication
and distribution of their exported files.

Resetting the application does not delete files
previously saved or distributed by the user.

## 5. Images and Branding

Photographs and logos shall be processed locally.

Image type, dimensions and file size shall be validated.

Active image formats and embedded executable content
shall not be accepted through the guided builder.

Image metadata shall not be retained in generated
contact-sharing artifacts.

## 6. Network Privacy

The application shall not transmit entered contact
information to external services.

No analytics, advertising, tracking scripts,
remote QR generation or telemetry are permitted.

Contact information shall not be placed in
application URLs or network request parameters.

## 7. Static Hosting

GitHub Pages may deliver static application files.

Hosting-provider infrastructure may independently
process ordinary request metadata, including IP addresses.

4o11o does not control the hosting provider's logs.

Downloaded offline operation avoids the need to
contact GitHub Pages during application use.

## 8. External Links

Users may intentionally navigate to external websites.

Those websites operate under their own privacy
and data-handling policies.

4o11o does not control external website behavior.

## 9. Public Repository Hygiene

Real user contact profiles shall not be committed
as development fixtures or test artifacts.

Automated verification shall use synthetic information.

Existing owner-published contact page content is
separate from contact information entered into the builder.

## 10. Privacy Verification

Release acceptance shall verify:

- No unauthorized outbound network activity.
- No application-managed persistent contact storage.
- Safe handling of malformed imported information.
- Correct enforcement of field-sharing selections.
- Clear disclosure warnings.
- Effective application-state reset.
- Offline operation.
- No unintended information in exported artifacts.
