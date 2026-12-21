import type { Config } from '@duckduckgo/autoconsent';

/**
 * autoconsent settings, chosen in docs/research.md: make every banner go away by any means.
 * Which button gets clicked doesn't matter (map 001, D1).
 */
export const autoconsentConfig: Partial<Config> = {
  enabled: true,
  // Every rule has opt-out steps; some have no opt-in steps, and the heuristic has no opt-in at all.
  autoAction: 'optOut',
  // Widest heuristic for banners no rule knows: reject, else acknowledge, else the single accept button.
  heuristicMode: 'tier2',
  // Hide known banners from document_start, so they don't flash before they are clicked.
  enablePrehide: true,
  // Hide banners that have nothing to click, when no clicking rule matched.
  enableCosmeticRules: true,
  enableGeneratedRules: true,
  // Catch banners inserted after load.
  enablePopupMutationObserver: true,
  // After the first opt-out, also dismiss a Google Funding Choices dialog shown on top of it.
  detectMultipleCmps: true,
  logs: {
    lifecycle: false,
    rulesteps: false,
    detectionsteps: false,
    evals: false,
    errors: false,
    messages: false,
    waits: false,
  },
};
