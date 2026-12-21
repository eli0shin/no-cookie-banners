---
Assigned-To:
Tags:
  - wayfinder-map
Parent:
Blocked-By: []
---
# Cookie banners never show up

## Destination

Eli's own Chrome extension that gets every cookie consent banner out of his way automatically, so he can remove the superagent extension. It is published to the Chrome Web Store from CI on merge, like my-go-links' browser extension (`~/code/my-go-links/.github/workflows/publish-browser-extensions.yml`, Eli's Chrome developer account).

## Eli's words (Chief chat, 2026-12-20)

- Why: superagent "misses a ton of common cookie banners. I just had to manually click the fucking cookie banner on Bamboo Labs Maker World website", and "It will randomly just fucking throw me ... over to there. Hey, we've clicked a lot of fucking banners for you" — its weekly-limit paywall page (screenshot: `/Users/elioshinsky/Desktop/Screenshots/Screenshot 2026-12-20 at 10.41.13 PM.png`). "I'm not gonna pay for this shit".
- Which button: "I kind of don't care which buttons get clicked if it asks for multiple fucking things. Whatever's the easiest, I am so not fucking picky. I just don't want to see the banners".
- Order: "start with a research of the extensions that are out there, what approaches they take to identifying cookie banners, identifying the buttons ... Take an approach based off of that, right? To build, the best one and then just get it going."
- Testing: "Start by installing it, use computer use so that you can do a local install of it in developer modes that we can test it out. Go to some pages that have cookie consent banners on them and see that they click, that they don't show up, that it clicks them automatically".
- Setup and publishing: "You got full free. Reign here" — "set up everything that you need to get it going and to get it auto-publishing when I merge PRs in and stuff like that. I don't care".
- Goal: "I want to be able to remove this fucking dumbass super agent extension, but not have to deal with cookie banners."

## Rules every worker follows

- No load or stress tests on Eli's machine, including forcing CPU saturation to reproduce a flake.
- Write to anyone as Eli (Slack, email or any other message) only with his specific authority for that message.
- Ask (through the orchestrator) before an irreversible step, anything that reaches other people, or new work, unless Eli authorized that specific step. Authorized: setting up everything needed to build the extension and auto-publish it to the Chrome Web Store when PRs merge; pushing commits to this repo; using computer use to load the extension unpacked in developer mode in Eli's Chrome and test it on real sites.
- Removing the superagent extension from Eli's Chrome is Eli's call: never remove it. Leave it as it is.
- Which consent button gets clicked doesn't matter (D1). The goal is that Eli never sees the banner.

## Decisions so far

- D1 (Eli): any button that makes the banner go away is fine; pick whatever is easiest and most reliable. "I just don't want to see the banners".
- D2 (Eli): research first. Survey existing extensions and how they find cookie banners and their buttons, then build on the best approach found.
- D3 (Eli): test by loading it unpacked in developer mode in Eli's own Chrome, using computer use, and visiting real pages with cookie banners (Bamboo Lab Maker World, makerworld.com, included). Check the banners get handled automatically and don't show.
- D4 (Eli): CI publishes to the Chrome Web Store when PRs merge to `main`, through Eli's Chrome developer account, like my-go-links (`~/code/my-go-links/.github/workflows/publish-browser-extensions.yml`).
- D5: repo is `github.com/eli0shin/no-cookie-banners`, landing branch `main`. Public (Eli, Chief chat 2026-12-20): "No cookie banner should be a public repo so that the CLI is that the CI time is free on GitHub Actions and there's no reason for it to be private."
- D6 (orchestrator, from research PR #1 under Eli's setup authority): rules ship bundled in releases, never fetched at run time, because Chrome Web Store MV3 policy forbids running remotely fetched logic. Freshness comes from an automated PR (for example Dependabot) that bumps the rules library; merging it publishes per D4.
- D7 (Eli, answer to q1, 2026-12-20): Chrome Web Store visibility: "unlisted".
- D8 (Eli, answer to q2, 2026-12-20): rules-library bump PRs merge themselves when CI passes: "auto-merge, a bot opens the pr".

## Not yet specified


## Out of scope

- Removing superagent (Eli decides that himself).

## Resolution

All executable children done (002-005). Research in docs/research.md; extension running unpacked in Eli's Chrome from ~/.local/share/no-cookie-banners/unpacked; live check in docs/live-check.md; store item gikgbjehamebeldamgcpeibdodaaemia (Unlisted), 0.1.15 submitted by CI from merge of PR #5 and in store review.
