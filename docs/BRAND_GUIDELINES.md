# 4o11o - Brand and Theme Guidelines

Document version: 1.0
Target release: 1.0.0
Date: 2026-12-18
Owner: Richard Kelly

## 1. Brand Identity

Official name: 4o11o
Pronunciation: Follow

The numerals 4 and 11 represent the F and double L.
Together, the numerals reference 411 information.

The two lowercase o characters are letters,
not numeric zero characters.

Primary tagline: Get my 411.
Functional tagline: Create. Scan. Share.
Supporting statement:
Your identity. Your information. Your control.

4o11o is an independent personal open-source project.

Its branding shall remain distinct from PORT::ZERO
Cyber Solutions and Faulty Logic Labs.

The selected name has not received formal
trademark clearance.

## 2. Official Brand Palette

| Color | Hex |
|---|---|
| Signature Indigo | #4F46E5 |
| Graphite | #111827 |
| Steel Slate | #475569 |
| Cloud | #F8FAFC |
| Pure White | #FFFFFF |
| Silver | #CBD5E1 |

Signature Indigo is the primary brand accent.

Green is reserved for successful operations
and confirmation states.

## 3. Default Theme Tokens

| CSS variable | Default |
|---|---|
| --bg-color | #F8FAFC |
| --surface-color | #FFFFFF |
| --text-color | #111827 |
| --muted-text-color | #475569 |
| --border-color | #CBD5E1 |
| --control-border-color | #64748B |
| --accent-color | #4F46E5 |
| --accent-hover-color | #4338CA |
| --accent-text-color | #FFFFFF |
| --success-color | #15803D |
| --warning-color | #92400E |
| --error-color | #B91C1C |
| --qr-foreground | #000000 |
| --qr-background | #FFFFFF |
| --border-radius | 12px |

Use locally available system fonts.

No remote font dependencies are permitted.

## 4. Built-in Theme Presets

| Token | Default | Professional Light | Professional Dark | Monochrome |
|---|---|---|---|---|
| Background | #F8FAFC | #F1F5F9 | #18181B | #F5F5F5 |
| Surface | #FFFFFF | #FFFFFF | #27272A | #FFFFFF |
| Text | #111827 | #0F172A | #FAFAFA | #171717 |
| Muted text | #475569 | #475569 | #D4D4D8 | #525252 |
| Border | #CBD5E1 | #CBD5E1 | #52525B | #D4D4D4 |
| Accent | #4F46E5 | #2563EB | #A78BFA | #262626 |
| Accent hover | #4338CA | #1D4ED8 | #C4B5FD | #404040 |
| Accent text | #FFFFFF | #FFFFFF | #18181B | #FFFFFF |
| Control border | #64748B | #64748B | #A1A1AA | #64748B |
| Success | #15803D | #15803D | #86EFAC | #15803D |
| Warning | #92400E | #92400E | #FCD34D | #92400E |
| Error | #B91C1C | #B91C1C | #FCA5A5 | #B91C1C |

All presets require accessibility verification.

## 5. User Customization

Users shall be able to:

- Select a built-in theme.
- Configure a custom hexadecimal accent color.
- Preview presentation changes immediately.
- Independently configure builder and card themes.
- Include theme preferences in profile exports.
- Restore default settings.

Technical users may modify distributed CSS
source code under the MIT License.

## 6. Theme Security and Accessibility

- Accept only allowlisted theme identifiers.
- Validate custom colors as six-digit hex values.
- Prevent arbitrary CSS or script injection.
- Enforce normal text contrast of at least 4.5:1.
- Verify applicable WCAG 2.2 AA requirements.
- Reject inaccessible theme combinations.
- Preserve visible keyboard focus indicators.
- Prevent network requests from theme changes.

## 7. QR Presentation

QR presentation shall remain independent of themes.

- Black QR modules.
- White QR background.
- Minimum four-module quiet zone.
- No decorative modification of encoded modules.
- No logo overlays on the QR code itself.

Users may customize the surrounding card
presentation without altering QR integrity.

## 8. Logo and Application Icon

The wordmark shall preserve the exact 4o11o spelling.

Typography shall clearly distinguish lowercase o
characters from numeric zero characters.

The official logo and application icon will be
developed during application interface design.

Conceptual branding is not a finalized logo asset.

## 9. Verification

Brand and theme implementation shall comply with
CON-THM-001 through CON-THM-011.

Acceptance requires AC-015 and AC-016 verification,
with QR integrity verified under AC-009.
