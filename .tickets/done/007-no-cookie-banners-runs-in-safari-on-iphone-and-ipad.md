---
Assigned-To: no-cookie-banners@007-no-cookie-banners-runs-in-safari-on-iphone-and-ipad
Tags: []
Parent: 006-no-cookie-banners-in-safari-on-iphone-and-ipad
Blocked-By: []
---
# No Cookie Banners runs in Safari on iPhone and iPad

Implements map 006, D1 and D4. Read the parent, including Rules every worker follows.

An iPhone and iPad app that carries this extension for Safari, built from the same source and rules as the Chrome version. In Safari on both, banners are dismissed or hidden without Eli doing anything, including banners inside frames, and the toolbar popup lists what was handled. The app's own screen says how to turn the extension on and allow it on every website, since iOS leaves that to the user.

Not checked by anyone yet: whether Safari on iOS supports what the Chrome version relies on. `src/background.ts` uses document IDs (`sender.documentId`, `documentIds` in `scripting.executeScript`, `webNavigation.getFrame({ documentId })`), `sender.documentLifecycle` and scripts run in the page's own world. Find out in the simulator, not only from documentation. Useful sources:

- Apple's list of differences: https://developer.apple.com/documentation/safariservices/assessing-your-safari-web-extension-s-browser-compatibility
- Safari extensions already built on autoconsent: fernandoslee/autoconsent-safari and Kuuko.
- `~/code/my-go-links/safari-extension-app`, Eli's other Safari extension. Read it only.

008 will compile this app on Linux with Eli's fork of `xtool`, not Xcode. What that can't build is in Hordex's answer, `~/.local/state/tickets/hordex/done/006-find-out-whether-hordex-can-build-for-testflight-on-linux.md`; an Icon Composer icon is one such thing.

Done when it is merged and, in Safari on an iPhone Duo and an iPad mini simulator, the repo's test pages with banners lose them and the one without is left alone. The PR says what was seen on each. If Safari can't do something the Chrome version does, tell the orchestrator what Eli would notice.

## Resolution

Merged PR #6 as 5c3dc60. In Safari on iPhone Duo and iPad mini simulators (iOS 27.3), every test page with a banner lost it, the banner inside a frame included, and the page without one was left alone. The only code Safari needed is `src/page-of-frame.ts`. Not checked: private tabs, going Back to an earlier page, a real device.

For 008: run `npm run ios:project` first, which needs XcodeGen and also writes the shared scheme `NoCookieBanners`. The version is fixed at 0.1.0 (build 1) in `ios/project.yml`, so 008 sets it for each release. The Linux build hasn't been tried.
