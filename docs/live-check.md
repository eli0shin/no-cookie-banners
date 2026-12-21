# Live check on real sites

Ticket 005 (map 001, D3): the extension loaded unpacked in Eli's own Chrome, then visited on real pages that show cookie consent banners. Checked on 2026-12-20 and 2026-12-21.

## Setup

- Eli's Chrome, Default profile, from the US. superagent (4.7.4) stayed installed and enabled throughout.
- No Cookie Banners 0.1.0 loaded unpacked in developer mode from `~/.local/share/no-cookie-banners/unpacked`, a copy of `dist/unpacked`. The first pass ran the build from `main` (ff192c5). The rows marked "fixed" were checked again with this PR's build, which is what the directory holds now.
- Each page opened in a background tab. After it loaded, the result was read from the extension's own per-tab record (`chrome.storage.session`, the record behind the badge), through the service worker console. A page script also checked whether a consent banner was still on screen, and screenshots confirmed the misses.
- A site where Eli had already answered the banner shows no banner. For MakerWorld, its TrustArc consent cookies and storage were removed first, so the banner showed again.

## Result

Every banner that showed is gone. 14 were handled by autoconsent's bundled rules. Five were missed by the build from `main` and are fixed in this PR with rules in `src/custom-rules.ts`, each with an end-to-end test.

| Site | Consent platform | Record | Result |
|---|---|---|---|
| makerworld.com | TrustArc | `clicked: TrustArc-top` | Handled |
| trustarc.com | TrustArc | `clicked: TrustArc-top` | Handled |
| salesforce.com | OneTrust | `clicked: Onetrust` | Handled |
| dr.dk | Cookiebot | `clicked: Cybotcookiebot` | Handled |
| didomi.io | Didomi | `clicked: didomi` | Handled |
| dm.de | Usercentrics | `clicked: usercentrics-api` | Handled |
| spiegel.de | Sourcepoint | `clicked: sourcepoint-top` | Handled |
| chip.de | Sourcepoint | `clicked: sourcepoint-top` | Handled |
| maersk.com | Cookie Information | `clicked: Cookie Information Banner` | Handled |
| vestas.com | Cookie Information | `clicked: Cookie Information Banner` | Handled |
| giallozafferano.it | iubenda | `clicked: iubenda` | Handled |
| osano.com | Osano | `clicked: osano` | Handled |
| cookieyes.com | CookieYes | `clicked: cookieyes` | Handled |
| complianz.io | Complianz | `clicked: Complianz banner` | Handled |
| check24.de | check24's own | `clicked: check24-retry`, 3 loads of 3 | Missed, fixed |
| lemonde.fr | Le Monde's own consent wall | `clicked: lemonde-wall` | Missed, fixed |
| corriere.it | RCS consent wall | `clicked: rcs-privacy-wall` (clean profile) | Missed, fixed |
| gazzetta.it | RCS consent wall | `clicked: rcs-privacy-wall` (clean profile) | Missed, fixed |
| wetter.com | contentpass consent wall | `clicked: wetter-contentpass` (clean profile) | Missed, fixed |

### The misses

- **check24.de.** autoconsent's `check24` rule clicks "Nur notwendige Cookies" once. On one load of two the banner stayed, no consent cookie was set, and the record still said `clicked: check24`: the link is in the page before check24's script handles clicks on it, so an early click is lost. The `check24-retry` rule clicks again until the banner goes. With it, 3 loads of 3 in Eli's Chrome ended with the banner gone and `c24consent=f` (necessary cookies only).
- **lemonde.fr.** No rule matched, so the heuristic clicked "Reject all cookies". Le Monde then shows a "Subscribe to help support the work of our entire newsroom" sheet with no close button. The `lemonde-wall` rule clicks Accept instead, which removes the wall (D1: any button that makes it go away). Checked in Eli's Chrome after removing Le Monde's stored refusal.
- **corriere.it, gazzetta.it** (RCS Mediagroup) **and wetter.com** (contentpass). Consent walls whose only alternative to accepting is a paid subscription ("Rifiuta e abbonati", "Werbefrei für 3,99€ / Monat"). No rule matched, and the heuristic deliberately skips "reject and subscribe" buttons, so the wall stayed. `rcs-privacy-wall` and `wetter-contentpass` click accept. In Eli's Chrome these walls were later accepted by something else, most likely superagent, and the sites restored that consent even after the cookies and storage a page script can reach were cleared, so the walls no longer show there. The fixed rules were checked on the live sites in a fresh Chromium profile with only this extension loaded.

### Sites that reload after the click

corriere.it, gazzetta.it and wetter.com reload the page after the wall is accepted. The record entry belongs to the page before the reload, so the reloaded page's badge shows no count even though the extension removed the wall. The tab's record keeps the earlier page, which is where the entries above were read.

## No banner shown

These showed no consent banner to a US visitor, or Eli had already answered it, so there was nothing to handle. The extension's record for each was empty.

- Consent platforms' own sites: onetrust.com, cookiebot.com (US and German pages), usercentrics.com, iubenda.com, termly.io, axept.io.
- Others: okta.com, nvidia.com, ikea.com/de, jysk.dk, novonordisk.com, theguardian.com/uk, mirror.co.uk, thesun.co.uk, independent.co.uk, fanpage.it, ilmeteo.it, ilfattoquotidiano.it, ilsole24ore.com, pcgamesn.com, dexerto.com, screenrant.com.
- 3D-printing sites: bambulab.com, us.store.bambulab.com (shows a newsletter sign-up, not a consent banner), thingiverse.com, instructables.com, thangs.com.
- Blocked by a bot check, so not checked: stackoverflow.com, booking.com, printables.com.

No site found shows a Quantcast (InMobi Choice) banner to a US visitor, so Quantcast was not seen live. autoconsent's bundled rules cover it.
