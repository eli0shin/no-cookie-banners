import type { AutoConsentCMPRule } from '@duckduckgo/autoconsent';

const wetterAccept =
  'xpath///*[@role="dialog" or @id="cmp-paywall"]//button[contains(normalize-space(.), "Akzeptieren und weiter")]';

// iubenda's banners can ask to press the button again ("Press again to continue 1/2"), so keep clicking.
const gediAccept: AutoConsentCMPRule['optOut'] = [
  {
    if: { visible: '.cookiewall' },
    then: [{ click: '#cookieWallConsentButton' }],
    else: [{ waitForThenClick: '#iubenda-cs-banner .iubenda-cs-accept-btn', retry: 10, retryInterval: 500 }],
  },
];

const ilfattoDismiss: AutoConsentCMPRule['optOut'] = [
  {
    if: { visible: '#fov-noconsent' },
    then: [{ hide: '#fov-noconsent' }],
    else: [{ waitForThenClick: '#cl-consent [data-role="b_agree"]' }],
  },
];

const appConsentFrame = 'iframe[srcdoc*="cdn.appconsent.io/tcf2-clear/"]';

const iubendaReject = ['tb-banner-wrapper', 'tb-banner-footer', '.tb-footer-button', 'button'];

/**
 * Our own rules, in autoconsent's JSON rule format (docs/rule-syntax.md in the autoconsent package),
 * for banners the bundled rules and the heuristic miss. They run alongside the bundled rules; a rule
 * whose `runContext.urlPattern` matches the page is tried before autoconsent's generic rules.
 *
 * Give each rule a `runContext.urlPattern` limiting it to the sites it was written for, and add a
 * fixture and an end-to-end test under tests/e2e for it. docs/live-check.md records the sites each
 * rule was checked on.
 */
export const customRules: AutoConsentCMPRule[] = [
  {
    // autoconsent's own check24 rule clicks "Nur notwendige Cookies" once. The link is in the page before
    // check24's script handles clicks on it, so an early click is lost and the banner stays. Click again
    // until the banner goes.
    name: 'check24-retry',
    runContext: { urlPattern: '^https?://([^/]+\\.)?check24\\.de/' },
    prehideSelectors: ['.c24-cookie-consent-wrapper'],
    detectCmp: [{ exists: '.c24-cookie-consent-wrapper .c24-cookie-consent-functional' }],
    detectPopup: [{ visible: '.c24-cookie-consent-notice' }],
    optIn: [
      {
        waitForThenClick:
          '.c24-cookie-consent-notice .c24-cookie-consent-button:not(.c24-cookie-consent-button-secondary)',
        retry: 10,
        retryInterval: 500,
      },
    ],
    optOut: [
      {
        waitForThenClick: '.c24-cookie-consent-wrapper .c24-cookie-consent-functional',
        retry: 10,
        retryInterval: 500,
      },
    ],
  },
  {
    // Le Monde's consent wall: "Reject all cookies" leads to a "subscribe to continue" sheet that can't be
    // closed, so accept instead. Any button that makes the banner go away is fine (map 001, D1).
    name: 'lemonde-wall',
    runContext: { urlPattern: '^https?://([^/]+\\.)?lemonde\\.fr/' },
    prehideSelectors: ['.gdpr-lmd-wall'],
    detectCmp: [{ exists: '.gdpr-lmd-wall' }],
    detectPopup: [{ visible: '.gdpr-lmd-wall' }],
    optIn: [{ waitForThenClick: '.gdpr-lmd-wall button[data-gdpr-expression="acceptAll"]' }],
    optOut: [{ waitForThenClick: '.gdpr-lmd-wall button[data-gdpr-expression="acceptAll"]' }],
  },
  {
    // RCS Mediagroup's consent wall (Corriere della Sera, La Gazzetta dello Sport): accept, or reject and
    // pay for a subscription. Accept (map 001, D1). No `retry`: the site reloads the page after the click,
    // and waiting to retry would outlast the page, so the result would never be reported.
    name: 'rcs-privacy-wall',
    runContext: { urlPattern: '^https?://([^/]+\\.)?(corriere|gazzetta)\\.it/' },
    prehideSelectors: ['.privacy-cp-wall'],
    detectCmp: [{ exists: '.privacy-cp-wall #privacy-cp-wall-accept' }],
    detectPopup: [{ visible: '.privacy-cp-wall' }],
    optIn: [{ waitForThenClick: '#privacy-cp-wall-accept' }],
    optOut: [{ waitForThenClick: '#privacy-cp-wall-accept' }],
  },
  {
    // wetter.com's contentpass wall: accept advertising, or pay for an ad-free subscription. Accept (map 001, D1).
    // No `retry`, for the same reason: the site reloads the page after the click. The wall's class names are
    // generated, and both choices are the same kind of button, so the accept button is found by its text.
    name: 'wetter-contentpass',
    runContext: { urlPattern: '^https?://([^/]+\\.)?wetter\\.com/' },
    prehideSelectors: ['#cmp-wetter', '[role="dialog"][data-programmatic-component="overlay"]'],
    detectCmp: [{ exists: wetterAccept }],
    detectPopup: [{ visible: wetterAccept }],
    optIn: [{ waitForThenClick: wetterAccept }],
    optOut: [{ waitForThenClick: wetterAccept }],
  },
  {
    // La Repubblica and La Stampa (GEDI) use iubenda's banner, but refusing leads to a wall that asks for a
    // subscription. Accept instead (map 001, D1), also when an earlier refusal already brought up the wall.
    name: 'gedi-cookie-wall',
    runContext: { urlPattern: '^https?://([^/]+\\.)?(repubblica|lastampa)\\.it/' },
    prehideSelectors: ['#iubenda-cs-banner', '.cookiewall'],
    detectCmp: [{ any: [{ exists: '#iubenda-cs-banner' }, { exists: '.cookiewall' }] }],
    detectPopup: [{ any: [{ visible: '#iubenda-cs-banner .iubenda-cs-accept-btn' }, { visible: '.cookiewall' }] }],
    optIn: gediAccept,
    optOut: gediAccept,
  },
  {
    // Le Figaro sends visitors who refuse to a page that asks them to log in. Accept instead (map 001, D1).
    name: 'lefigaro-appconsent',
    runContext: { urlPattern: '^https?://([^/]+\\.)?lefigaro\\.fr/' },
    prehideSelectors: [appConsentFrame],
    // The script comes before the banner. Wait for the banner from then on, or autoconsent's rule finds it first.
    detectCmp: [{ exists: 'script[src*="cdn.appconsent.io/tcf2-clear/"]' }],
    detectPopup: [{ visible: appConsentFrame }],
    optIn: [{ waitForThenClick: [appConsentFrame, '.button__acceptAll'] }],
    optOut: [{ waitForThenClick: [appConsentFrame, '.button__acceptAll'] }],
  },
  {
    // heise's Sourcepoint banner, in its own frame. autoconsent refuses in the settings panel, but heise only lets
    // subscribers refuse advertising, so the panel stays open, unless autoconsent's rule for the page around it
    // hides the banner first. Accept in the banner instead (map 001, D1).
    name: 'heise-sourcepoint',
    runContext: { main: false, frame: true, urlPattern: '^https?://cmp\\.heise\\.de/index\\.html' },
    // The address is enough, as in autoconsent's rule. Waiting for the button here would let that rule go first.
    detectCmp: [{ exists: 'html' }],
    detectPopup: [{ visible: '.sp_choice_type_11', check: 'any' }],
    optIn: [{ waitForThenClick: '.sp_choice_type_11' }],
    optOut: [{ waitForThenClick: '.sp_choice_type_11' }],
  },
  {
    // Il Fatto Quotidiano opens a "you refused advertising" wall after a refusal, and for visitors outside Europe,
    // who were never asked. The wall is in every page, hidden until then, so this rule also has to handle the
    // Clickio banner that European visitors get: accept that one (map 001, D1). The wall's own accept button only
    // works in Europe, and the page can open the wall again after it is closed, so hide the wall.
    name: 'ilfatto-consent',
    runContext: { urlPattern: '^https?://([^/]+\\.)?ilfattoquotidiano\\.it/' },
    prehideSelectors: ['#cl-consent', '#fov-noconsent'],
    detectCmp: [{ any: [{ exists: '#cl-consent' }, { exists: '#fov-noconsent' }] }],
    detectPopup: [{ any: [{ visible: '#cl-consent' }, { visible: '#fov-noconsent' }] }],
    optIn: ilfattoDismiss,
    optOut: ilfattoDismiss,
  },
  {
    // iubenda's own site uses a newer banner than the one autoconsent's rule knows, built from nested web components.
    name: 'iubenda-site',
    runContext: { urlPattern: '^https?://([^/]+\\.)?iubenda\\.com/' },
    prehideSelectors: ['tb-banner-wrapper'],
    detectCmp: [{ exists: 'tb-banner-wrapper' }],
    detectPopup: [{ visible: iubendaReject }],
    optIn: [{ waitForThenClick: iubendaReject, retry: 10, retryInterval: 500 }],
    optOut: [{ waitForThenClick: iubendaReject, retry: 10, retryInterval: 500 }],
  },
  {
    name: 'ikea-cookie-consent',
    runContext: { urlPattern: '^https?://([^/]+\\.)?ikea\\.com/' },
    prehideSelectors: ['ikea-cookie-consent'],
    detectCmp: [{ exists: 'ikea-cookie-consent' }],
    detectPopup: [{ visible: ['ikea-cookie-consent', '#consent-banner'] }],
    optIn: [{ waitForThenClick: ['ikea-cookie-consent', '#consent-banner-accept-all'], retry: 10, retryInterval: 500 }],
    optOut: [
      { waitForThenClick: ['ikea-cookie-consent', '#consent-banner-reject-optional'], retry: 10, retryInterval: 500 },
    ],
  },
  {
    name: 'adidas-consent-modal',
    runContext: { urlPattern: '^https?://([^/]+\\.)?adidas\\.[a-z.]+/' },
    prehideSelectors: ['.cookie-consent-modal'],
    detectCmp: [{ exists: '#glass-gdpr-default-consent-accept-button' }],
    detectPopup: [{ visible: '#glass-gdpr-default-consent-accept-button' }],
    optIn: [{ waitForThenClick: '#glass-gdpr-default-consent-accept-button', retry: 10, retryInterval: 500 }],
    optOut: [{ waitForThenClick: '#glass-gdpr-default-consent-accept-button', retry: 10, retryInterval: 500 }],
  },
  {
    // autoconsent's `pmc-privacy-banner` rule for the same notice also needs OneTrust, which The Verge doesn't load.
    name: 'theverge-privacy-notice',
    runContext: { urlPattern: '^https?://([^/]+\\.)?theverge\\.com/' },
    prehideSelectors: ['aside[aria-labelledby="pmc-privacy-banner-heading"]'],
    detectCmp: [{ exists: 'aside[aria-labelledby="pmc-privacy-banner-heading"]' }],
    detectPopup: [{ visible: 'aside[aria-labelledby="pmc-privacy-banner-heading"]' }],
    optIn: [
      { waitForThenClick: 'aside[aria-labelledby="pmc-privacy-banner-heading"] button', retry: 10, retryInterval: 500 },
    ],
    optOut: [
      { waitForThenClick: 'aside[aria-labelledby="pmc-privacy-banner-heading"] button', retry: 10, retryInterval: 500 },
    ],
  },
];
