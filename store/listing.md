# Chrome Web Store listing

What the Developer Dashboard holds for the item. The store keeps these fields itself; the publish workflow only uploads new code. Change them in the dashboard and update this file to match.

## Store listing

- **Name and summary:** from the manifest (`name`, `description`).
- **Category:** Tools.
- **Language:** English (United States).
- **Icon:** `src/icons/icon-128.png`.
- **Screenshot:** `store/screenshot.png` (1280×800).
- **Small promo tile:** `store/promo-tile.png` (440×280).
- **Homepage URL:** https://github.com/eli0shin/no-cookie-banners
- **Support URL:** https://github.com/eli0shin/no-cookie-banners/issues

Render the images again after changing `store/screenshot.html` or `store/promo-tile.html`: `node store/render.mjs`.

### Description

> Gets cookie consent banners out of the way automatically, so you never see them.
>
> When a page shows a cookie consent banner, No Cookie Banners dismisses it for you. It clicks reject where it can, otherwise whichever button makes the banner go away, and hides banners that have nothing to click. Banners from known consent platforms are hidden from the moment the page starts loading, so they don't flash on screen.
>
> It is built on DuckDuckGo's open-source autoconsent library, with its rules for about 2,000 consent platforms and sites, plus a heuristic for banners no rule knows. The rules ship inside the extension; nothing is downloaded while you browse.
>
> The toolbar badge counts the banners handled on the current page. Click the icon to see which ones and how.
>
> No data leaves your browser. The extension has no servers and no analytics.
>
> Source code: https://github.com/eli0shin/no-cookie-banners

## Privacy practices

- **Single purpose:** Dismisses cookie consent banners on the web pages you visit, so you don't have to.
- **Permission justifications:**
  - `scripting`: Runs autoconsent's page-world steps, which some consent platforms' rules need in order to dismiss their banner. Only snippets bundled in the extension run; no code is fetched or received.
  - `storage`: Keeps the per-tab record of handled banners that the toolbar badge and popup show, in session storage.
  - `webNavigation`: Finds which page a frame belongs to, so a banner handled in a frame is counted on the right page.
  - Host permissions (all http and https sites): Cookie banners appear on any site, so the content script must run on every http and https page to find and dismiss them.
- **Data usage:** collects none of the listed data types. Certifies that it doesn't sell or transfer user data to third parties, doesn't use or transfer it for purposes unrelated to the item's single purpose, and doesn't use or transfer it to determine creditworthiness or for lending.
- **Privacy policy URL:** https://github.com/eli0shin/no-cookie-banners/blob/main/PRIVACY.md (`PRIVACY.md`). The store requires a reachable one before an item can be submitted.

## Distribution

- **Visibility:** Unlisted (map 001, D7): installable from its link, not shown in store search.
- **Payments:** free of charge.
- **Regions:** all.
