import type { AutoConsentCMPRule } from '@duckduckgo/autoconsent';

/**
 * Our own rules, in autoconsent's JSON rule format (docs/rule-syntax.md in the autoconsent package),
 * for banners the bundled rules and the heuristic miss. They run alongside the bundled rules.
 *
 * Give each rule a `runContext.urlPattern` limiting it to the sites it was written for, and add a
 * fixture and an end-to-end test under tests/e2e for it.
 */
export const customRules: AutoConsentCMPRule[] = [];
