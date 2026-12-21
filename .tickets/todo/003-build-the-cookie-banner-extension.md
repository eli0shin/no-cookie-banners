---
Assigned-To:
Tags: []
Parent: 001-cookie-banners-never-show-up
Blocked-By:
  - 002-research-how-cookie-banner-extensions-find-banners-and-buttons
---
# Build the cookie banner extension

Implements map 001, D1 and D2. Read the parent, including Rules every worker follows, and the recommendation in `docs/research.md`.

Build the Chrome (Manifest V3) extension on the approach `docs/research.md` recommends, so cookie consent banners are handled automatically and Eli doesn't see them. Clicking any button that dismisses the banner is fine (D1).

- It records what it handled per tab (for example a toolbar badge count), so a live check can tell this extension handled a banner rather than another extension.
- One command builds an unpacked-loadable directory and the store zip.
- PR CI runs the project's checks and tests.
- README says how to build and load it unpacked.
