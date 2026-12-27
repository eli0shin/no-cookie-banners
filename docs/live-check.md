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

# Safari on iPhone and iPad

Ticket 009 (map 006, D1): the app from `ios/` in Safari on an iPhone Duo and an iPad mini (A20 Pro) simulator, both on iOS 27.3, on the sites above plus 41 other popular ones. Checked on 2026-12-27, from the US.

## Setup

- The extension was turned on and allowed on every website, as the app says to. A second, test-only extension reported what was still on screen 13 seconds after each page started loading. A screenshot was taken about 20 seconds after each page was opened.
- One simulator and one page at a time, each site with no earlier answer stored. The exceptions are makerworld.com, spiegel.de and lemonde.fr, which the iPhone had already opened in a trial run; Le Monde's wall was handled in that one.
- The iPhone went first, with the build from `main`. Every site that needed a fix was then checked again on it with the new rules. The iPad ran the whole list with the new rules, except heise.de's, which came from its result and was then checked on both.
- The iPhone Duo was closed, so Safari was on its front screen. Its larger inner screen wasn't checked.
- On the iPhone, iOS's question about Safari using the location covered part of the screenshots from ilmeteo.it on. For those sites the result rests on the test extension's report and the parts still visible.

## Result

Of the 90 sites, 42 showed a banner. 41 of those are gone on both devices. nu.nl's is not.

### Handled by autoconsent's rules

The same on both devices:

| Site | Record |
|---|---|
| makerworld.com, trustarc.com, bambulab.com | `clicked: TrustArc-top` |
| salesforce.com | `clicked: Onetrust` |
| dr.dk | `clicked: Cybotcookiebot` |
| didomi.io, elpais.com | `clicked: didomi` |
| dm.de, zalando.de | `clicked: usercentrics-api` |
| spiegel.de, chip.de, bild.de, zeit.de, politico.eu | `clicked: sourcepoint-top` |
| maersk.com, vestas.com | `clicked: Cookie Information Banner` |
| giallozafferano.it | `clicked: iubenda` |
| osano.com | `clicked: osano` |
| cookieyes.com | `clicked: cookieyes` |
| complianz.io | `clicked: Complianz banner` |
| termly.io | `clicked: Termly` |
| cnn.com | `clicked: wbd-legal-terms` |
| medium.com | `clicked: ketch` |
| samsung.com | `clicked: samsung.com` |
| hm.com | `clicked: hmgroup-turbocookie` |
| euronews.com | `clicked: HEURISTIC-REJECT` |
| lego.com | `lego`, after the visitor's own tap on Continue in the site's age gate, which carries a line about cookies |

### Handled by the rules from ticket 005

check24.de, lemonde.fr, corriere.it and gazzetta.it: gone on both.

### Missed, and fixed

Each has a rule in `src/custom-rules.ts` and an end-to-end test, and is gone on both devices. Where the page was also loaded in Chromium, `main`'s build missed it there too, so Chrome gets these fixes as well. adidas.com blocked Chromium.

| Site | What went wrong | Rule |
|---|---|---|
| wetter.com | The wall changed since 2026-12-21, and its class names are now generated | `wetter-contentpass`, updated |
| repubblica.it, lastampa.it | Refusing leads to a "subscribe or accept" wall. The banner can also ask to press the button again | `gedi-cookie-wall` accepts, and keeps pressing |
| lefigaro.fr | Refusing leads to a login page | `lefigaro-appconsent` accepts |
| ilfattoquotidiano.it | A "you refused advertising" wall, shown though nobody was asked | `ilfatto-consent` hides it, and accepts the banner European visitors get |
| iubenda.com | A newer iubenda banner that no rule knew, which asks to press the button again | `iubenda-site` |
| ikea.com/de | IKEA's own banner, which no rule knew | `ikea-cookie-consent` |
| adidas.com | adidas's own dialog, which no rule knew | `adidas-consent-modal` |
| theverge.com | autoconsent's rule for this notice also expects OneTrust, which wasn't on the page | `theverge-privacy-notice` |
| heise.de | Stuck in the settings panel on the iPad: only subscribers can refuse advertising. On the iPhone the banner was hidden in time | `heise-sourcepoint` accepts; 3 loads of 3 on each device |

lastampa.it was added after repubblica.it's miss, so it was only checked with the fix. The banner European visitors get on ilfattoquotidiano.it couldn't be seen from the US, so only the test covers that part.

### Not fixed

- **nu.nl.** New visitors are sent to a full-page consent gate at myprivacy.dpgmedia.nl. In Chromium, its "Akkoord" button ignored clicks made by a script and worked at once with real input, which an extension can't produce. The gate therefore stays until the visitor taps a button. The record wrongly says `clicked: HEURISTIC-TIER2`. DPG Media's other sites may use the same gate.

## No banner shown

No consent banner on either device:

- Consent platforms' own sites: onetrust.com, cookiebot.com/de, usercentrics.com, axept.io.
- From the earlier list: okta.com, nvidia.com, jysk.dk, novonordisk.com, theguardian.com/uk, mirror.co.uk, independent.co.uk, fanpage.it, ilmeteo.it, ilsole24ore.com, pcgamesn.com, dexerto.com, screenrant.com, us.store.bambulab.com, thingiverse.com, instructables.com, thangs.com, stackoverflow.com, booking.com, printables.com.
- Others: bbc.com, nytimes.com, reuters.com, forbes.com, businessinsider.com, wired.com, ft.com, reddit.com, tripadvisor.com, airbnb.com, spotify.com, pinterest.com, linkedin.com, microsoft.com, adobe.com, canva.com, nike.com, fandom.com, youtube.com.
- bloomberg.com shows "We've updated our terms" with an Accept button. That is about its terms of service, not cookies, so it was left alone.

## Couldn't be checked fully

- **thesun.co.uk, techcrunch.com:** a notice about an ad blocker covers the page. It shows without this extension too.
- **amazon.de, tiktok.com:** on the iPad, a "continue shopping" page and a login puzzle came up instead of the site. On the iPhone neither showed a consent banner.

## Left out

To spare the Mac the simulators ran on, 71 sites from the first list weren't visited: 20minutes.fr, accuweather.com, aljazeera.com, allrecipes.com, anthropic.com, arstechnica.com, atlassian.com, bol.com, cloudflare.com, cnet.com, coursera.org, cults3d.com, dell.com, duolingo.com, dw.com, ea.com, ebay.com, economist.com, elmundo.es, epicgames.com, etsy.com, expedia.com, faz.net, figma.com, focus.de, gamespot.com, golem.de, healthline.com, howtogeek.com, hp.com, hubspot.com, ibm.com, idealo.de, ign.com, imdb.com, jpost.com, kleinanzeigen.de, lenovo.com, leparisien.fr, marca.com, marktplaats.nl, mediamarkt.de, myminifactory.com, nintendo.com, notion.com, openai.com, oracle.com, otto.de, playstation.com, prusa3d.com, quora.com, slack.com, soundcloud.com, store.steampowered.com, stripe.com, sueddeutsche.de, t-online.de, techradar.com, timeanddate.com, timesofisrael.com, tomsguide.com, twitch.tv, uber.com, udemy.com, uniqlo.com, washingtonpost.com, weather.com, webmd.com, zara.com, zendesk.com, zoom.us.
