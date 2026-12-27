---
Assigned-To:
Tags:
  - wayfinder-map
Parent:
Blocked-By: []
---
# No cookie banners in Safari on iPhone and iPad

## Destination

Cookie banners go away on their own in Safari on Eli's iPhone Duo and iPad mini, as they do in Chrome on his Mac. The app comes to him through TestFlight, released from this repo.

## Eli's words

- Via the Chief of Staff, assignment a60 (2026-12-27): "we should spin up an orchestrator for that project and have it build a version of that for Safari. If it's possible, so that I can have that same no cookie banners experience on my phone and my iPad as well."

The Chief adds: the extension works great in Chrome, but Eli still sees cookie banners all the time on his phone. Same rules as the Chrome version. Deliver through TestFlight.

## Rules every worker follows

- Map 001's rules hold here, with its D1: which button gets clicked doesn't matter, only that Eli never sees the banner.
- No load or stress tests on Eli's Mac.
- Don't install a build on Eli's iPhone or iPad. They get builds from TestFlight. Test in simulators you make for this work, and delete them when you're done.
- Ask through the orchestrator before anything on Apple's websites or API that creates, changes or removes something in Eli's account, and before using his signing files.
- The Chrome extension keeps working and publishing as it does now.

## Decisions so far

### D1. The same extension in Safari

Eli: "that same no cookie banners experience on my phone and my iPad as well". The rules are the ones the Chrome version uses, `src/custom-rules.ts` included.

### D2. No GitHub macOS runners

The Chief reports it as Eli's decision: Apple releases don't use GitHub's macOS runners. Horde and Hordex build, sign and upload to TestFlight on Linux.

### D3. Fresh rules and fresh builds without Eli

- Map 001's D4, D6 and D8 carry over: rules ship inside the app, every merge that changes the extension publishes, and Dependabot's weekly autoconsent bump merges itself and publishes to TestFlight too. From the Chief: without this the iPhone's rules would go stale.
- TestFlight builds expire after 90 days. A monthly job in Eli's homelab, owned by the orchestrator in `~/code/my-go-links` (its map 040), triggers a fresh build of each app through GitHub's API. This app gets a workflow it can trigger.

### D4. The orchestrator's choices, open to change

- Bundle IDs `com.eli0shin.no-cookie-banners` and `com.eli0shin.no-cookie-banners.extension`, after Hordex's.
- The app is called No Cookie Banners and uses the Chrome extension's icon.

### D5. The Apple and GitHub setup is the orchestrator's to do

Eli (answer to q1, 2026-12-27): "A", yes to all of it, set up as Hordex is:

- Register the two app IDs in D4 and make a signing profile for each.
- An App Store Connect app called "No Cookie Banners", with an internal tester group that has only Eli in it. If the name is taken, a close variation for the listing; on the device it still says No Cookie Banners.
- A new App Store Connect API key for this app, with the App Manager role.
- Secrets in this repo: that key, the profiles and the Apple Distribution certificate Horde and Hordex use, in an environment only `main` can use, which strangers' pull requests can't read.
- A read-only deploy key for `eli0shin/xcode-sdk`.
- Done 2026-12-27: the app record is No Cookie Banners, `6852764311`. Its internal group "Testers" has only Eli and gets every build. All secrets are set in `signed-release`. Local copies are in `~/.local/state/no-cookie-banners-signing`; never print, copy into the repo or delete them. The certificate and profiles expire 2027-12-24.
- Nothing goes to the App Store or to anyone but Eli.

### D6. NU.nl stays a known exception

Eli (answer to q2, 2026-12-27): "A", leave it as a known exception. Its consent page, and probably those of DPG Media's other sites, seems to accept only a real tap. The extension doesn't try to get around it.

## Not yet specified

## Out of scope

- Safari on the Mac.

- Told to Eli 2026-12-27, his to decide: in dark mode on iPhone, Safari's title above the popup is white on white. Fixing it would also change Chrome's popup.
- The monthly job is live and its GitHub token can reach this repo (MyGoLinks orchestrator, t40k, 2026-12-27). Once 008's workflow has put a build on TestFlight, send t40k its file name, ref and inputs so this app is added.

## Resolution

007, 008 and 009 are done. No Cookie Banners is on TestFlight for Eli, and every merge and the weekly rules bump put up a new build. Eli, via the Chief of Staff (2026-12-27): "ok salesforce worked. i tjibk i had already accepted the banner on other sites so it wasnt showing". That is the only real-device check so far, and he didn't say which device.

Results from the simulators are in `docs/live-check.md`. Not checked there: Safari on the Duo's inner screen, private tabs, and going Back to an earlier page.
