---
Assigned-To: no-cookie-banners@005-install-unpacked-in-eli-s-chrome-and-check-live-sites
Tags: []
Parent: 001-cookie-banners-never-show-up
Blocked-By: []
---
# Install unpacked in Eli's Chrome and check live sites

Implements map 001, D3. Read the parent, including Rules every worker follows.

Using computer use, load the extension unpacked in developer mode in Eli's own Chrome. Load it from a stable directory outside any worktree, `~/.local/share/no-cookie-banners/unpacked` (a copy of the build output from `main`), so it keeps working after worktrees are cleaned up. Leave superagent installed.

Visit real pages that show cookie consent banners, makerworld.com included, plus a spread of common consent platforms (OneTrust, Cookiebot, Didomi, Quantcast, TrustArc, Usercentrics, Sourcepoint and others). Confirm on each that this extension handled the banner automatically and it doesn't show, using the extension's own per-tab record. Fix any banner it misses in this PR, with a test where practical.

Deliverable: a PR with any fixes and `docs/live-check.md` listing each site checked and the result, and the extension left running unpacked in Eli's Chrome from the stable directory.
