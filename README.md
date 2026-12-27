# No Cookie Banners

A Chrome (Manifest V3) extension that gets cookie consent banners out of the way automatically, so you never see them. Which button it clicks doesn't matter: it takes whichever one makes the banner go away. An iPhone and iPad app carries the same extension for Safari (see [Safari on iPhone and iPad](#safari-on-iphone-and-ipad)).

It is built on DuckDuckGo's [autoconsent](https://github.com/duckduckgo/autoconsent) library, as `docs/research.md` recommends:

- **Rules for known consent platforms** (OneTrust, Cookiebot, TrustArc, Sourcepoint, Didomi and about 2,000 more) click the reject button, or whatever dismisses the banner. Known banners are hidden from the moment the page starts loading, so they don't flash on screen.
- **A heuristic for banners no rule knows** clicks reject if there is one, otherwise an acknowledge button ("OK", "Got it"), otherwise the only accept button.
- **Cosmetic rules** hide banners that have nothing to click.

The rules are bundled into the extension and never downloaded at run time. They get fresher when the `@duckduckgo/autoconsent` version in `package.json` is bumped and a new version is published. Dependabot opens a PR for that every week, and it merges itself once PR CI passes, which publishes the new rules to the Chrome Web Store and TestFlight (`.github/workflows/merge-rules-bump.yml`). Only Dependabot's own autoconsent bump, changing nothing but `package.json` and `package-lock.json`, is merged this way.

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

The version comes from `package.json`. Store releases set their own version (see below).

## Load it unpacked in Chrome

1. Run `npm run build`.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `dist/unpacked` directory.
4. Pin the extension from the puzzle-piece menu to see its badge.

After rebuilding, click the reload arrow on the extension's card in `chrome://extensions`. Chrome loads the directory in place, so copy `dist/unpacked` somewhere stable first if the checkout may move or be deleted.

## Safari on iPhone and iPad

`ios/` is an app that carries the extension for Safari on iOS 26.2 or later. It holds the files in `dist/unpacked` as they are, so Safari gets the same code and rules as Chrome. The app's one screen says how to turn the extension on and allow it on every website, which iOS leaves to the user.

Requires Xcode and [XcodeGen](https://github.com/yonaskolb/XcodeGen) (`brew install xcodegen`).

```sh
npm run ios:project   # builds the extension, then writes ios/NoCookieBanners.xcodeproj
```

Open the project in Xcode and run it in a simulator, then follow the steps in the app. Merges to `main` reach TestFlight without a Mac (see [Releasing to TestFlight](#releasing-to-testflight)). The project isn't committed: change `ios/project.yml` instead, and run `npm run ios:project` again after changing the extension.

Safari differs from Chrome in one thing the extension uses: it looks frames up by tab and frame id, not by document id (`src/page-of-frame.ts`). The end-to-end tests run in Chromium only, so check a change to `src/background.ts` or `src/content.ts` in a simulator too.

`node ios/render-icon.mjs` renders the app icon from `src/icons/icon.svg`.

## Checks and tests

```sh
npm run check     # typecheck, lint, format check and unit tests
npm run build
npx playwright install chromium   # once
npm run test:e2e  # loads dist/unpacked in Chromium and visits banner fixture pages
```

The end-to-end tests serve the pages in `tests/e2e/fixtures/` from a local server and check that each banner is dismissed and counted on the badge. CI runs all of these on every pull request to `main`.

## Publishing to the Chrome Web Store

`.github/workflows/publish.yml` publishes every merge to `main` that changes the extension's code, build or dependencies (`src/`, `scripts/`, `package.json`, `package-lock.json`). It runs the checks, builds the zip, uploads it to the store and submits it for review. The store warns that access to every site may need an in-depth review; the extension needs that access, so warnings don't block the submission, and the run summary lists them. The store publishes it automatically once it passes review. A version still waiting for review is cancelled and replaced by the newer one. A merge made by a workflow starts no push run, so `merge-rules-bump.yml` starts the publish workflow itself after it merges a rules bump.

Each release needs a higher version, so nobody bumps it by hand: the workflow takes major and minor from `package.json` and uses the number of commits on `main` as the last part, for example `0.1.42`. Bump major or minor in `package.json` only to mark a bigger change.

To retry a failed publish, run the workflow from the Actions tab on `main`. It republishes `main`'s current commit, and does nothing if the store already has that version, or a newer one, in review or published. Re-running an older run therefore never replaces a newer version.

The workflow signs in to Google with GitHub's OIDC token through Workload Identity Federation, so the repository holds no secrets. It reads these repository variables:

- `CHROME_WEBSTORE_EXTENSION_ID`: the store item's ID.
- `CHROME_WEBSTORE_PUBLISHER_ID`: the developer account's publisher ID.
- `CHROME_WEBSTORE_SERVICE_ACCOUNT`: the service account linked to the publisher in the Developer Dashboard (**Account > Service account**). A publisher can link only one, so it is shared with Eli's other extensions: `mygolinks-chrome-publisher@mygolinks.iam.gserviceaccount.com`.
- `CHROME_WEBSTORE_WORKLOAD_IDENTITY_PROVIDER`: the `no-cookie-banners` provider in the `github-actions` Workload Identity pool of Google Cloud project `mygolinks`. It accepts tokens from this repository only (repository ID `1505104034`), and that repository may impersonate the service account.

The listing text, privacy answers and store images are in `store/` (see `store/listing.md`). The store keeps them itself; the workflow uploads only the code.

## Releasing to TestFlight

`.github/workflows/ios.yml` puts every merge to `main` that changes the app or the extension it carries (`src/`, `scripts/`, `package.json`, `package-lock.json`, `ios/`) on TestFlight, for the internal testers only. It runs on Linux, with no Mac involved, and passes only once the testers have the build. A merge made by a workflow starts no push run, so `merge-rules-bump.yml` starts it after a rules bump, as it does the Chrome publish.

1. **Build the extension**, with the version the Chrome Web Store gets for the same commit, for example `0.1.42`.
2. **Build the app** around it with [xtool](https://github.com/eli0shin/xtool) (`ios/scripts/linux-build.sh`), and check that it holds exactly the files in `dist/unpacked`.
3. **Sign and put on TestFlight**: `ios/scripts/sign-ipa.py` signs it, and `ios/scripts/testflight-upload.py` uploads it and waits for Apple.

Pull requests that change the app run the first two. Forks' and Dependabot's get no secrets, so they run only the first; the app around a rules bump is first built after it merges.

- **The same commit again:** TestFlight's builds expire after 90 days. To put `main` up again, start the workflow on `main`, from the Actions tab or with `POST /repos/eli0shin/no-cookie-banners/actions/workflows/ios.yml/dispatches` and `{"ref": "main"}`, which takes a token with this repository's **Actions** permission, read and write. It takes no inputs and needs nothing left from earlier runs. Eli's homelab does this once a month.
- **Build number:** the commit's time in UTC, then `.1`, `.2` and so on when that commit is built again. Once a newer commit's build is up, re-running an older commit's run fails.
- **Apple's files:** the build needs parts of Xcode from the private `eli0shin/xcode-sdk`, read with the `XCODE_SDK_DEPLOY_KEY` repository secret, a read-only deploy key. This repository is public, so nothing from there may reach a cache, an artifact or a log. The built app has pieces of it linked in, so it goes from one job to the next encrypted (`ios/scripts/sealed-app.py`).
- **A new Xcode:** put its files in `eli0shin/xcode-sdk`, then set `XCODE_SDK`, `SWIFT` and the XcodeGen cache's key in `ios.yml`.
- **Signing secrets** are in the `signed-release` environment, which only `main` can use:
  - `APPLE_TEAM_ID`, `APPLE_DISTRIBUTION_CERTIFICATE_BASE64` and `APPLE_DISTRIBUTION_CERTIFICATE_PASSWORD`;
  - `APP_STORE_PROVISIONING_PROFILE_APP_BASE64` and `APP_STORE_PROVISIONING_PROFILE_EXTENSION_BASE64`, an App Store profile for each bundle ID;
  - `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_API_ISSUER_ID` and `APP_STORE_CONNECT_API_KEY_P8`, the key that uploads.

  The run fails when the certificate, a profile or the key has expired or doesn't match.

## Adding a rule for a banner it misses

Add a rule in autoconsent's [rule format](https://github.com/duckduckgo/autoconsent/blob/main/docs/rule-syntax.md) to `src/custom-rules.ts`. Limit it to its site with `runContext.urlPattern`. Then add a fixture page and an end-to-end test for it; `serveFixtureAt` in `tests/e2e/fixtures.ts` serves the fixture at the site's own URL, so the rule's `urlPattern` matches. Where the rule would help everyone, consider contributing it to autoconsent too.

## Licence notices

This extension bundles [@duckduckgo/autoconsent](https://github.com/duckduckgo/autoconsent), unmodified, under the Mozilla Public License 2.0. Its source code is available at https://github.com/duckduckgo/autoconsent. The build ships autoconsent's licence and this notice in `LICENSE-autoconsent.txt` and `THIRD_PARTY_NOTICES.txt`.
