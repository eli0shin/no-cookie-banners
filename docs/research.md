# How cookie banner blockers find banners and buttons

Research for ticket 002 (map 001, D1 and D2). The question: how do existing extensions, libraries and browsers find cookie consent banners and the buttons that dismiss them, how do they keep up with new banners, may we reuse their work, and how do they run under Manifest V3 (MV3) in Chrome? The goal is that Eli never sees a banner. Which button gets clicked doesn't matter (D1).

Sources were read on 2026-12-20. Links to GitHub are pinned to the commit that was read.

## Recommendation

**Build the extension on DuckDuckGo's [autoconsent](https://github.com/duckduckgo/autoconsent) library (`@duckduckgo/autoconsent` on npm, MPL-2.0), with its rules bundled into the extension and refreshed by our own releases.** Configure it for "make the banner go away by any means":

| Setting | Value | Why |
|---|---|---|
| `autoAction` | `'optOut'` | All 2,092 JSON rules have opt-out steps, but 59 have no opt-in steps, and the heuristic rule has no opt-in at all ([base.ts L489-L491][ac-base-optin]). Opt-out covers the most banners. |
| `heuristicMode` | `'tier2'` | The widest heuristic setting, closest to D1's "any button that dismisses it" ([types.ts L147-L154][ac-heuristic-levels]). For a banner with no rule it clicks reject if there is one. Otherwise, if the banner has a settings button, it does nothing. Otherwise it clicks an acknowledge button ("OK", "Got it"), or else accept, but only when there is exactly one accept button ([heuristic-classify.ts L32-L55][ac-classify]). |
| `enablePrehide` | `true` | Known banners are hidden with CSS from `document_start`, before they are detected and clicked, so they never flash on screen ([rule-syntax.md L16][ac-prehide]). |
| `enableCosmeticRules` | `true` | 304 rules only hide a banner when there is nothing to click. They run only when no clicking rule matched ([web.ts L230][ac-cosmetic-fallback]). |
| `enableGeneratedRules` | `true` | Adds the crawler-generated per-site rules ([utils.ts L94][ac-defaults]). |
| `enablePopupMutationObserver` | `true` | Catches banners inserted after load. Ghostery ships with it on ([Ghostery autoconsent.js L70-L82][gh-config]). |

Reasons:

1. **It has the widest, freshest coverage.** About 2,040 hand-maintained JSON rules, 52 crawler-generated rules and 10 coded rules for the hardest platforms (OneTrust, Cookiebot, TrustArc, Sourcepoint, consentmanager and others) ([rules/autoconsent][ac-rules], [rules/generated][ac-generated], [lib/cmps][ac-cmps]). Releases ship almost daily: 19.0.0 through 19.4.0 were published to npm on 14 to 18 December 2026, 344 versions in total (`npm view @duckduckgo/autoconsent time`). The changelog shows daily rule sweeps and crawl-driven fixes ([CHANGELOG.md][ac-changelog]).
2. **It already fixed MakerWorld.** autoconsent PR [#2649][ac-pr-2649], titled "Rule fix for Site Breakage: makerworld.com", merged 2026-11-19. It handles the exact TrustArc failure described under [Superagent](#superagent-and-makerworld) below.
3. **It handles banners no rule knows about.** Its heuristic mode finds fixed, sticky and dialog-like popups, checks that their text reads as a consent notice (a few hundred patterns in several languages, with exclusions for age gates and legal agreements), and classifies their buttons ([heuristic-detection.md][ac-heuristic-doc], [heuristics.ts][ac-heuristics]). It deliberately skips some banners: one with no reject button but a settings button ("Accept all" plus "Manage preferences", a very common layout) is classified `none` and left alone, as is one with more than one accept button ([heuristic-classify.ts L32-L55][ac-classify]). So the heuristic is a partial fallback, not a guarantee.
4. **It is proven under MV3 in Chrome.** Its reference extension is MV3 with a service worker and `scripting` permission ([manifest.mv3.json][ac-manifest]). Ghostery's MV3 extension ships it as "Never-Consent", bundling `compact-rules.json` at build time ([Ghostery autoconsent.js L12-L13][gh-import]) and running autoconsent's page-world snippets through `chrome.scripting.executeScript` in the `MAIN` world ([L101][gh-eval]). Those snippets are functions inside the package, so no remote code runs.
5. **We may reuse it.** MPL-2.0 is file-level copyleft: we can bundle the unmodified npm package into an extension under any licence, provided we tell users where its source is (MPL §3.2; [MPL FAQ Q8][mpl-faq]). A line in the README and store listing pointing to the autoconsent repo meets that. Changes we make to autoconsent's own files would have to be published under MPL. Our own rules can live in our own files.
6. **It is a library, not an app.** We write the content script, background worker and badge ourselves, which ticket 003 needs anyway (per-tab record of what was handled). autoconsent reports each step to the background worker (`cmpDetected`, `popupFound`, `optOutResult`, `autoconsentDone`; [api.md][ac-api]), which gives us the per-tab badge directly.

**Keep the rules current by shipping releases, not by downloading rules at run time.** The Chrome Web Store's MV3 policy forbids "building an interpreter to run complex commands fetched from a remote source, even if those commands are fetched as data" ([MV3 requirements][cws-mv3]). autoconsent rules are step programs (click, wait, if/then, eval snippet ids), so fetching them at run time is a review risk. Bundling them is what Ghostery and uBO Lite do. With D4's publish-on-merge, an automated weekly (or daily) dependency bump PR for `@duckduckgo/autoconsent`, merged automatically when CI passes, keeps the store copy within days of upstream. Ticket 004 owns that.

**Expect a gap: banners with accept and settings buttons but no reject button, on sites no rule covers.** The heuristic skips them by design (reason 3), and D1 is that Eli never sees a banner, so ticket 003 should plan for covering them: our own rules for the ones we find, and the EasyList layer below if there are many.

**If live checks (ticket 005) find banners autoconsent misses**, add our own rules in autoconsent's JSON format in our repo, passed in alongside the bundled ones. If there are many misses, the next layer is EasyList Cookie's site-specific hiding and blocking rules (see [Filter lists](#filter-lists-easylist-cookie-and-ublock-cookie-notices)). Don't start with that layer: converting filter-list syntax to MV3 is substantial work, and generic hiding rules break pages ([EasyList COOKIE_CONSENTS.md][el-consents]).

**Leave superagent installed while testing.** Both extensions will race on the same banners. Ticket 003's per-tab record tells us which one handled each banner.

## The approaches

Every tool combines some of these:

| Approach | How it finds the banner | How it gets rid of it | Banner seen? | Consent stored? |
|---|---|---|---|---|
| **Consent platform rules** (autoconsent, Consent-O-Matic, superagent, Firefox) | CSS or XPath selectors that identify a consent management platform (CMP) such as OneTrust or TrustArc, then a visibility check | Clicks the reject, accept or settings buttons the rule names, or calls the platform's JS API | No, if pre-hidden while the rule runs | Yes, so the banner doesn't come back |
| **Generic heuristics** (autoconsent heuristic mode, IDCAC default click handler) | Scans for fixed or dialog-like elements whose text reads as a consent notice | Classifies buttons by text (reject, acknowledge, accept) and clicks one | Briefly, until detected | Yes |
| **Cosmetic hiding** (EasyList Cookie, uBlock cookie list, Cookie Dialog Monster, IDCAC CSS) | Large lists of CSS selectors, generic (`##.cookie-banner`) and per site | `display: none`, plus fixes for scroll locks and overlays | No | No: the site still thinks you haven't answered, and some features (embeds, video) stay off |
| **Block the consent script** (EasyList Cookie network rules) | Per-site URL rules for the CMP's script | The script never loads, so no banner is drawn | No | No |
| **Set the consent cookie** (Firefox cookie injection, uBO `trusted-set-cookie`, IDCAC cookie handlers) | Per-site cookie name and value | Writes the cookie the CMP looks for before the page loads | No | Yes, forged |

Platform rules plus heuristics are the only combination that both avoids the banner and records an answer the site understands, so pages behave normally afterwards. Hiding and blocking are fallbacks.

## Survey

### DuckDuckGo autoconsent (the recommended base)

- **What it is:** the library DuckDuckGo's browser apps use to handle consent popups ([readme.md L9][ac-readme]). Ghostery's Never-Consent is built on it too.
- **Finding banners:** each rule has `detectCmp` (is the platform on the page) and `detectPopup` (is its popup visible), made of `exists` and `visible` steps on CSS or XPath selectors. Selector chains can enter open shadow roots and same-origin iframes ([rule-syntax.md][ac-rule-syntax]). Rules can be limited to a URL pattern or to frames (`runContext`). Hard platforms are TypeScript classes ([lib/cmps][ac-cmps]).
- **Finding buttons:** rules name buttons by selector (`waitForThenClick`), can call the platform's JS API through bundled main-world snippets (`eval`), and can verify the result (`test`). The heuristic mode collects popups by walking the DOM for fixed, sticky and dialog-like elements, optionally hit-testing a grid of viewport points, and classifies the buttons in them (`button`, `input[type=button|submit]`, `a`, `[role=button]`, `[class*=button]`) by their text ([heuristics.ts L5-L32][ac-heuristics-head]). It only runs in the top frame.
- **Avoiding flicker:** each rule lists `prehideSelectors`, hidden with `opacity` and `z-index` from `document_start` until the rule finishes or a timeout passes.
- **Keeping up:** DuckDuckGo staff, a crawler that generates per-site rules, and automated rule-update and rule-sweep PRs from DuckDuckGo's breakage triage (authored as `@daxtheduck`), which remove stale rules and fix broken ones. Every rule has end-to-end Playwright tests against real sites in several regions (`tests/sites/*.json`; [AGENTS.md L64][ac-agents]). Releases ship most weekdays.
- **Licence:** MPL-2.0 ([LICENSE][ac-license]).
- **MV3:** works. Content script at `document_start` in all frames, service worker, `scripting` for the main-world snippets ([manifest.mv3.json][ac-manifest]).

### Consent-O-Matic (Aarhus University)

- **Finding banners:** JSON rules per platform with a `presentMatcher` and a `showingMatcher`, using CSS selectors with text, style, display and child filters ([README][com-readme]).
- **Finding buttons:** it always works through the settings dialog: `HIDE_CMP`, `OPEN_OPTIONS`, `DO_CONSENT` (set each category toggle to the user's choice), `SAVE_CONSENT` ([README L190-L192][com-methods]). That's thorough for privacy but slower and more fragile than one click. There is no generic heuristic.
- **Keeping up:** about 204 rule files, fetched at run time from `raw.githubusercontent.com` ([GDPRConfig.js L335][com-list-url], [background.js L211][com-fetch]). Users report broken sites to a university server. The last commit to the repo was 2025-11-07, so rules are maintained slowly.
- **Licence:** MIT ([LICENSE][com-license]).
- **MV3:** yes, service worker ([manifest.chromium.json][com-manifest]). Fetching step-based rules at run time is what the MV3 policy quoted above describes, though the extension is still listed.
- **Verdict:** fewer rules, slower updates and a heavier click path than autoconsent. Not the base.

### Filter lists: EasyList Cookie and uBlock "Cookie Notices"

- **EasyList Cookie** ([easylist_cookie/][el-cookie]): about 15,300 lines of generic hiding selectors, 8,300 lines of site-specific hiding rules, and network rules that block consent scripts per site. For example it blocks `consent.trustarc.com` on makerworld.com ([easylist_cookie_thirdparty.txt L63][el-mw-block]) and hides `.c--anim` there ([easylist_cookie_specific_hide.txt L3699][el-mw-hide]). The maintainers prefer site-specific rules and cookie-setting scriptlets over generic hides, because generic hides break scrolling, clicks and embeds ([COOKIE_CONSENTS.md][el-consents]).
- **uBlock filters – Cookie Notices** ([annoyances-cookies.txt][ua-cookies]): about 5,800 lines, of which about 2,150 are scriptlets that click (`trusted-click-element`), set cookies or set local storage, for example on Google, YouTube and Facebook consent pages ([L126-L138][ua-google]).
- **Keeping up:** community maintainers, with commits daily. Brave enables both lists by default as its "Cookie notice blocker" ([Brave list_catalog.json L284][brave-catalog]).
- **Licence:** EasyList is dual GPLv3-or-later and CC BY-SA 3.0-or-later, with attribution to "The EasyList authors" ([EasyList licence][el-licence]). uAssets is GPLv3 ([LICENSE][ua-license]).
- **MV3:** uBO Lite compiles these lists into declarativeNetRequest rulesets and packaged scripts when the extension is built, offered as the optional "EasyList/uBO – Cookie Notices" ruleset ([uBlock rulesets.json L115][ubo-rulesets]). Its lists update only when the extension updates ([uBOL FAQ, "When do filter lists update?"][ubol-faq]). Generic cosmetic filtering is off by default in uBO Lite.
- **Verdict:** a good second layer for sites the rules miss, but it hides without answering. Reusing it means converting filter syntax and carrying GPL or CC BY-SA terms. Hold it in reserve.

### I still don't care about cookies (IDCAC fork)

- **How it works:** a large common CSS file of banner selectors (about 14,300 lines), per-site rules that pick CSS snippets or JS handlers, and a default click handler that maps known platform containers to the buttons to click ([0_defaultClickHandler.js][idcac-click], [rules.js][idcac-rules]). Other handlers set cookies, local storage and session storage. In its site rules, about 8,300 entries set a site-specific CSS rule and 3,150 use a shared CSS snippet, against about 4,100 that run a JS handler.
- **Keeping up:** community, active (last push 2026-12-20; release v1.1.9 on 2025-12-07).
- **Licence:** GPLv3.
- **MV3:** has an MV3 manifest ([manifest_v3.json][idcac-mv3]).
- **Verdict:** effective for hiding, but GPL, and its rules are tied to its own handler code. Not the base.

### Cookie Dialog Monster

Hid dialogs with CSS from a remote database of selectors and keywords, without consenting. Archived, with end of support on 2025-05-31 ([README L1][cdm-readme]). MIT. Not usable.

### Ghostery Never-Consent

autoconsent with Ghostery's settings: opt-out, cosmetic rules off, heuristic `reject` (or `off` for opt-in users), popup mutation observer on, hit-testing behind a flag ([Ghostery autoconsent.js L26-L31 and L70-L82][gh-config]). Ghostery's own filter-list blocker runs separately. This is the closest existing design to the recommendation, with a more cautious heuristic setting than D1 calls for.

### Superagent and MakerWorld

Superagent is closed source under an EULA, so nothing from it can be reused. The findings below come from the installed copy, version 4.7.4 (Chrome Web Store id `neooppigbkahgfdhbpbhcccgpimeaafi`), and the rule files it downloads.

- **How it works:** MV3, content script at `document_start` in all frames. It downloads `providers.json` (515 platform detectors, each one CSS selector) and `rules.json` (1,265 per-site and per-platform entries, base64-encoded JSON) from `https://files-prod.super-agent.com/public/` (`background.js`, `getProviderDetectors` and `getRules`). Entries either name `accept_all` and `reject_all` selectors or list step programs (`CLICK`, `DOM_NAVIGATE`, `CONSENT_CATEGORY`, `HIDE_CURRENT` and others). There is no generic heuristic: a banner whose platform and site aren't in its files is ignored.
- **It waits for the page to finish loading.** The content script does nothing until the window `load` event or 5 seconds, whichever comes first (`content.js`: `De = new Promise(... setTimeout(..., 5e3); addEventListener("load", ...))`, then `await De` before `runForURL`). Banners are visible for that whole time.
- **Free-tier cap: 10 sites a week.** `FREE_WEEKLY: 10` (`background.js`). Once the weekly count reaches the cap, `getUserEntitlement` returns false, the content script gets `NO_ENTITLEMENT` back instead of running a rule, and the extension opens its subscribe page. Eli's screenshot (`~/Desktop/Screenshots/Screenshot 2026-12-20 at 10.41.13 PM.png`) shows exactly this: "Free plan · You've reached your weekly limit · Stopped until Monday · 10 of 10 used". **After the tenth site each week, superagent handles nothing.** This alone explains "misses a ton of common cookie banners".
- **Stale rules for free users.** Detectors and rules are cached for 14 days on the free plan and 3 days on the paid plan (`expirationTimeFor`: `CDN_RESOURCES_FREE: 336*60` minutes, `CDN_RESOURCES_PAID: 4320` minutes; `Eo.getResource` picks the timeout by role).
- **MakerWorld:** makerworld.com uses TrustArc. Its page loads `consent.trustarc.com/v2/notice/iwe6eo` and stores `truste.*` and `notice_gdpr_prefs` consent keys (seen in Eli's Chrome, where the banner had already been answered). Superagent's TrustArc rules click `#truste-consent-required` for "reject all" and `#truste-consent-button` for "accept all" (`rules.json`, entries `TrustArc` and `trustarcbar`). On MakerWorld in implied-consent regions such as the US, `#truste-consent-required` is present but hidden and not wired to anything, so clicking it does nothing. autoconsent had the same bug and fixed it in [#2649][ac-pr-2649] by checking whether the click dismissed the banner and, if not, hiding the banner and declining all in TrustArc's preference centre ([trustarc-top.ts L66-L93][ac-trustarc]; test case for Bambu Lab's US store at [tests/sites/trustarc.json L22-L26][ac-trustarc-test]). So on MakerWorld superagent either hit the weekly cap or, with a "reject" preference, clicked a dead button and stopped. I couldn't reproduce this live, because Eli's profile has already answered MakerWorld's banner. Ticket 005's live check covers MakerWorld.

### Browsers

- **Chrome:** no built-in cookie banner handling, so an extension is needed.
- **Firefox:** had a built-in "cookie banner handling" feature (cookie injection first, then clicking) driven by a rule list. The list repository is archived and says the feature "is currently not enabled in Firefox" ([cookie-banner-rules-list README L6][moz-readme]). MPL-2.0.
- **Brave:** enables EasyList Cookie and uBlock's Cookie Notices list by default ([list_catalog.json L284][brave-catalog]), so it hides and blocks rather than answering. To find notices the lists miss, Brave built Cookiecrumbler, a crawler that detects consent notices on pages, optionally with an LLM, so maintainers can write rules ([cookiecrumbler README][brave-cc]). It is a maintenance tool, not something that runs in the browser.
- **DuckDuckGo browsers:** use autoconsent ([readme.md L9][ac-readme]).

## Risks and open points for ticket 003

- **Heuristic gaps.** With no matching rule, a banner whose buttons are accept plus settings (no reject), or that has more than one accept button, is skipped by the heuristic and stays on screen ([heuristic-classify.ts L32-L55][ac-classify]). Ticket 003 needs its own answer for these, such as our own rules or EasyList Cookie's site-specific rules.
- **Heuristic false positives.** Tier 2 clicks the single accept button on a popup with no reject or settings button whenever its text reads as a consent notice. autoconsent excludes age gates, legal agreements and investor gates ([heuristic-detection.md][ac-heuristic-doc]), and the heuristic never runs in iframes. Ghostery keeps hit-testing behind a flag because it can match in-page "Reject all" links. Start with hit-testing off, as autoconsent does by default ([utils.ts L113][ac-defaults]).
- **Size.** The npm package is 16 MB unpacked, but an extension needs only the bundled library and `compact-rules.json`.
- **API changes.** autoconsent shipped five major versions in 2026 (15.0.0 to 19.0.0); 19.0.0 removed `openCmp` ([CHANGELOG.md][ac-changelog]). Let the bump PR's CI catch breakage before it merges.
- **Both extensions installed.** Superagent stays installed (map 001 rules) and may click first on some sites. The per-tab record must come from our own autoconsent messages, not from whether the banner is gone.

[ac-readme]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/readme.md?plain=1#L9
[ac-license]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/LICENSE
[ac-rules]: https://github.com/duckduckgo/autoconsent/tree/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/rules/autoconsent
[ac-generated]: https://github.com/duckduckgo/autoconsent/tree/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/rules/generated
[ac-cmps]: https://github.com/duckduckgo/autoconsent/tree/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/cmps
[ac-changelog]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/CHANGELOG.md
[ac-api]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/docs/api.md
[ac-rule-syntax]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/docs/rule-syntax.md
[ac-prehide]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/docs/rule-syntax.md?plain=1#L16
[ac-heuristic-doc]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/docs/heuristic-detection.md
[ac-heuristics]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/heuristics.ts
[ac-heuristics-head]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/heuristics.ts#L5-L32
[ac-heuristic-levels]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/types.ts#L147-L154
[ac-base-optin]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/cmps/base.ts#L489-L491
[ac-cosmetic-fallback]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/web.ts#L230
[ac-defaults]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/utils.ts#L88-L116
[ac-manifest]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/addon/manifest.mv3.json
[ac-agents]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/AGENTS.md?plain=1#L64
[ac-classify]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/heuristic-classify.ts#L32-L55
[ac-trustarc]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/lib/cmps/trustarc-top.ts#L66-L93
[ac-trustarc-test]: https://github.com/duckduckgo/autoconsent/blob/16fc1aa84c7671ff13b5f2d67f1ff761e1458868/tests/sites/trustarc.json#L22-L26
[ac-pr-2649]: https://github.com/duckduckgo/autoconsent/pull/2649
[gh-import]: https://github.com/ghostery/ghostery-extension/blob/0b8d36fd8cf59a97ef7381d50f907629e114ff41/src/background/never-consent/autoconsent.js#L12-L13
[gh-config]: https://github.com/ghostery/ghostery-extension/blob/0b8d36fd8cf59a97ef7381d50f907629e114ff41/src/background/never-consent/autoconsent.js#L26-L82
[gh-eval]: https://github.com/ghostery/ghostery-extension/blob/0b8d36fd8cf59a97ef7381d50f907629e114ff41/src/background/never-consent/autoconsent.js#L101
[com-readme]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/README.md
[com-methods]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/README.md?plain=1#L186-L196
[com-list-url]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/Extension/GDPRConfig.js#L335
[com-fetch]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/Extension/background.js#L211
[com-license]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/LICENSE
[com-manifest]: https://github.com/cavi-au/Consent-O-Matic/blob/8ca8500d26434c586039e126ad091e1bfccd205d/Extension/manifest.chromium.json
[el-cookie]: https://github.com/easylist/easylist/tree/ca6d5ef26da6be33472c69774f71e15c364cd720/easylist_cookie
[el-mw-block]: https://github.com/easylist/easylist/blob/ca6d5ef26da6be33472c69774f71e15c364cd720/easylist_cookie/easylist_cookie_thirdparty.txt#L63
[el-mw-hide]: https://github.com/easylist/easylist/blob/ca6d5ef26da6be33472c69774f71e15c364cd720/easylist_cookie/easylist_cookie_specific_hide.txt#L3699
[el-consents]: https://github.com/easylist/easylist/blob/ca6d5ef26da6be33472c69774f71e15c364cd720/COOKIE_CONSENTS.md
[el-licence]: https://easylist.to/pages/licence.html
[ua-cookies]: https://github.com/uBlockOrigin/uAssets/blob/8b0f68ddebe8b35e85dff9041c5f02c781ffb288/filters/annoyances-cookies.txt
[ua-google]: https://github.com/uBlockOrigin/uAssets/blob/8b0f68ddebe8b35e85dff9041c5f02c781ffb288/filters/annoyances-cookies.txt#L126-L138
[ua-license]: https://github.com/uBlockOrigin/uAssets/blob/8b0f68ddebe8b35e85dff9041c5f02c781ffb288/LICENSE
[ubo-rulesets]: https://github.com/gorhill/uBlock/blob/5f4b98cf0e1ee7c27a10df7f8c6052c9d26c59e2/platform/mv3/rulesets.json#L115
[ubol-faq]: https://github.com/uBlockOrigin/uBOL-home/wiki/Frequently-asked-questions-(FAQ)#when-do-filter-lists-update
[brave-catalog]: https://github.com/brave/adblock-resources/blob/70528df4d81c381d5b8073eabe52f3a9ef64489c/filter_lists/list_catalog.json#L284
[brave-cc]: https://github.com/brave/cookiecrumbler/blob/d215ce44c7ec8c78cdcefcb14adfaebc4c8ae7d2/README.md
[idcac-click]: https://github.com/OhMyGuus/I-Still-Dont-Care-About-Cookies/blob/d4728187136f973c9fd59266b7f629a8228ea144/src/data/js/0_defaultClickHandler.js
[idcac-rules]: https://github.com/OhMyGuus/I-Still-Dont-Care-About-Cookies/blob/d4728187136f973c9fd59266b7f629a8228ea144/src/data/rules.js
[idcac-mv3]: https://github.com/OhMyGuus/I-Still-Dont-Care-About-Cookies/blob/d4728187136f973c9fd59266b7f629a8228ea144/src/manifest_v3.json
[cdm-readme]: https://github.com/wanhose/cookie-dialog-monster/blob/1b0f44bbf76ea9dbbed7287bc0aedb198d7c969c/README.md?plain=1#L1
[moz-readme]: https://github.com/mozilla/cookie-banner-rules-list/blob/7a68fd23729932a6dbd168b33b58b23442bc4754/README.md?plain=1#L5-L7
[cws-mv3]: https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements
[mpl-faq]: https://www.mozilla.org/en-US/MPL/2.0/FAQ/
