---
Assigned-To: no-cookie-banners@011-the-popup-and-its-title-read-properly-in-safari-and-chrome
Tags: []
Parent: 010-the-popup-reads-properly-in-light-and-dark-mode
Blocked-By: []
---

Implements map 010, D1, D2 and D3. Read the parent, including Rules every worker follows.

The title is unreadable on Eli's own phone with it closed; his screenshots are in D3.

In dark mode on iPhone, Safari's title above the popup is white on white, so it can't be read. Eli has seen it on his iPhone Duo, says the popup looks bad with the phone open too, and thinks Chrome has the same problem.

Everything in the popup, and the title Safari puts above it, can be read and looks right in light and dark mode:

- in Safari on the iPhone Duo, closed and open, and on the iPad mini
- in Chrome

That holds for each thing the popup can show: handled banners, a failed one, no banner on this page, and a page the extension doesn't run on.

The width stays 320px (D2).

Read in the code, not proven as the cause: `src/popup.html`, shared by both browsers, declares no `color-scheme` and has no dark styles. Its text colors are fixed dark ones.

Done when it is merged and the PR shows screenshots of the popup, before and after, in light and dark mode on each of those screens and in Chrome.

## Resolution

Merged PR #10 as 2c8875c. The popup follows light and dark mode in Safari and Chrome; the width is still 320px. The fixed title was seen in Safari on the closed iPhone Duo simulator, in dark and light mode. Not seen with the fix: Safari on the open Duo, a failed entry in Safari, the iPad mini. Eli called those off (map 010, D4).
