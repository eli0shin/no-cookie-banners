---
Assigned-To:
Tags: []
Parent: 010-the-popup-reads-properly-in-light-and-dark-mode
Blocked-By: []
---

Implements map 010, D1. Read the parent, including Rules every worker follows.

In dark mode on iPhone, Safari's title above the popup is white on white, so it can't be read. Eli has seen it on his iPhone Duo, says the popup looks bad with the phone open too, and thinks Chrome has the same problem.

Everything in the popup, and the title Safari puts above it, can be read and looks right in light and dark mode:

- in Safari on the iPhone Duo, closed and open, and on the iPad mini
- in Chrome

That holds for each thing the popup can show: handled banners, a failed one, no banner on this page, and a page the extension doesn't run on.

Read in the code, not proven as causes:

- `src/popup.html`, shared by both browsers, declares no `color-scheme` and has no dark styles. Its text colors are fixed dark ones.
- Its body is a fixed 320px wide, which may be part of why it looks bad in Safari's popup on the phone.

Done when it is merged and the PR shows screenshots of the popup, before and after, in light and dark mode on each of those screens and in Chrome.
