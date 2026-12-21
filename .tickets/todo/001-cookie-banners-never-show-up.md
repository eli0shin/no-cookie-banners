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
