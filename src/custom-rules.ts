import type { AutoConsentCMPRule } from '@duckduckgo/autoconsent';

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
    // No `retry`, for the same reason: the site reloads the page after the click.
    name: 'wetter-contentpass',
    runContext: { urlPattern: '^https?://([^/]+\\.)?wetter\\.com/' },
    prehideSelectors: ['#cmp-wetter'],
    detectCmp: [{ exists: '#cmp-paywall #cmp-btn-accept' }],
    detectPopup: [{ visible: '#cmp-paywall' }],
    optIn: [{ waitForThenClick: '#cmp-paywall #cmp-btn-accept' }],
    optOut: [{ waitForThenClick: '#cmp-paywall #cmp-btn-accept' }],
  },
];
