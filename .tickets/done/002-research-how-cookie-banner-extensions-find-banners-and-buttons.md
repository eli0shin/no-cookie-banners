---
Assigned-To: no-cookie-banners@002-research-how-cookie-banner-extensions-find-banners-and-buttons
Tags: []
Parent: 001-cookie-banners-never-show-up
Blocked-By: []
---
# Research how cookie banner extensions find banners and buttons

Implements map 001, D2 (and D1). Read the parent, including Rules every worker follows.

Survey the existing extensions and libraries that get rid of cookie consent banners, and the approaches they take to identifying banners and the buttons to click (or hide). Include superagent and why it misses common banners such as Bamboo Lab Maker World's (makerworld.com), and the approaches built into browsers where relevant. Cover how each keeps up with new banners, its licence (whether we may reuse its rules or code), and how it behaves under Manifest V3 in Chrome.

Recommend the approach the extension should take, aimed at "never see the banner" (D1), with reasons.

Deliverable: the write-up committed to this repo as `docs/research.md`, cited to primary sources (repos, docs, source code), merged through a PR.

## Resolution

Merged PR #1 as 224cc6b: `docs/research.md` recommends building on `@duckduckgo/autoconsent` with rules bundled (optOut, heuristic tier2, prehide, cosmetic and generated rules on). Expected gap for 003: accept-plus-settings banners with no rule.
