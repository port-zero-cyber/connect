# 4o11o — Optional Landing Page Attribution (Step 5.22)

## Public copy and destination

The exact footer text is **Created using 4o11o.** Only **4o11o** links to:

https://port-zero-cyber.github.io/connect/create/

This is the planned GitHub Pages builder location under the preserved `/connect/`
project route. The actual HTTPS destination must be checked at release time,
because the builder has not yet been published and reachability is not verified.

## Behavior

- Footer is centered inside the public contact card without a surrounding box.
- Enabled by default, can be disabled under Appearance and themes.
- Follows the active card theme with a small accessible hyperlink.
- Appears in public preview and authorized standalone HTML export only.
- Existing contact QR, website QR, landing page QR and VCF remain unchanged.
- Review explicitly includes or excludes attribution according to the setting.
- A changed setting invalidates existing artifact review/authorization.
- No tracking, analytics, remote images/scripts, or automatic network requests.
- Link navigation occurs only following a deliberate click.

## Private profile behavior

The existing version-1 JSON profile format accepts optional `attribution: { enabled: boolean }`.
New backups include it, old backups without it default to enabled. Restores are
covered by transactional rollback and review invalidation. Reset enables footer.

## Release gates

Verify actual official builder URL before deploying any exported sample page.
Verify keyboard focus, all four card themes, mobile viewports and physically
opened links in addition to automated tests. No production authorization is implied.
