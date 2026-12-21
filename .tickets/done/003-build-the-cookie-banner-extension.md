---
Assigned-To: no-cookie-banners@003-build-the-cookie-banner-extension
Tags: []
Parent: 001-cookie-banners-never-show-up
Blocked-By: []
---
# Build the cookie banner extension

Implements map 001, D1 and D2. Read the parent, including Rules every worker follows, and the recommendation in `docs/research.md`.

Build the Chrome (Manifest V3) extension on the approach `docs/research.md` recommends, so cookie consent banners are handled automatically and Eli doesn't see them. Clicking any button that dismisses the banner is fine (D1).

- It records what it handled per tab (for example a toolbar badge count), so a live check can tell this extension handled a banner rather than another extension.
- One command builds an unpacked-loadable directory and the store zip.
- PR CI runs the project's checks and tests.
- README says how to build and load it unpacked.

## Resolution

Merged PR #2 as eb6ac9e: MV3 extension on @duckduckgo/autoconsent 19.4.0 with bundled rules, per-page badge/popup record, `npm run build` (dist/unpacked + store zip), PR CI "Check, build and test". Permissions: scripting, storage, webNavigation, all http/https hosts. Version 0.1.0.
