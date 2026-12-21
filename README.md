# No Cookie Banners

A Chrome (Manifest V3) extension that gets cookie consent banners out of the way automatically, so you never see them. Which button it clicks doesn't matter: it takes whichever one makes the banner go away.

It is built on DuckDuckGo's [autoconsent](https://github.com/duckduckgo/autoconsent) library, as `docs/research.md` recommends:

- **Rules for known consent platforms** (OneTrust, Cookiebot, TrustArc, Sourcepoint, Didomi and about 2,000 more) click the reject button, or whatever dismisses the banner. Known banners are hidden from the moment the page starts loading, so they don't flash on screen.
- **A heuristic for banners no rule knows** clicks reject if there is one, otherwise an acknowledge button ("OK", "Got it"), otherwise the only accept button.
- **Cosmetic rules** hide banners that have nothing to click.

The rules are bundled into the extension and never downloaded at run time. They get fresher when the `@duckduckgo/autoconsent` version in `package.json` is bumped and a new version is published.

## What it handled

The toolbar badge shows how many banners the extension handled on the page in the current tab. Hover over the icon for the rule behind each one, or click it for a list. Each entry says whether the banner was `clicked` away, `hidden`, or `failed` (found but not dismissed). A banner gone with no badge count was handled by something else, such as another extension. Some sites reload the page after their banner is dismissed; the count then belongs to the page before the reload, so the reloaded page shows none.

## Build

Requires Node 22 or later.

```sh
npm ci
npm run build
```

This writes:

- `dist/unpacked/`, the extension directory to load unpacked;
- `dist/no-cookie-banners-<version>.zip`, the Chrome Web Store upload.

The version comes from `package.json`.

## Load it unpacked in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `dist/unpacked` directory.
4. Pin the extension from the puzzle-piece menu to see its badge.

After rebuilding, click the reload arrow on the extension's card in `chrome://extensions`. Chrome loads the directory in place, so copy `dist/unpacked` somewhere stable first if the checkout may move or be deleted.

## Checks and tests

```sh
npm run check     # typecheck, lint, format check and unit tests
npm run build
npx playwright install chromium   # once
npm run test:e2e  # loads dist/unpacked in Chromium and visits banner fixture pages
```

The end-to-end tests serve the pages in `tests/e2e/fixtures/` from a local server and check that each banner is dismissed and counted on the badge. CI runs all of these on every pull request to `main`.

## Adding a rule for a banner it misses

Add a rule in autoconsent's [rule format](https://github.com/duckduckgo/autoconsent/blob/main/docs/rule-syntax.md) to `src/custom-rules.ts`. Limit it to its site with `runContext.urlPattern`. Then add a fixture page and an end-to-end test for it; `serveFixtureAt` in `tests/e2e/fixtures.ts` serves the fixture at the site's own URL, so the rule's `urlPattern` matches. Where the rule would help everyone, consider contributing it to autoconsent too.

## Licence notices

This extension bundles [@duckduckgo/autoconsent](https://github.com/duckduckgo/autoconsent), unmodified, under the Mozilla Public License 2.0. Its source code is available at https://github.com/duckduckgo/autoconsent. The build ships autoconsent's licence and this notice in `LICENSE-autoconsent.txt` and `THIRD_PARTY_NOTICES.txt`.
