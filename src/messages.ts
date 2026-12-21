import type { ContentScriptMessage } from '@duckduckgo/autoconsent';

/**
 * The top frame tells the worker its page became the shown one without loading again: restored from
 * the back/forward cache, or a prerendered page activated. Content scripts don't run again then.
 */
export interface PageShownMessage {
  type: 'pageShown';
}

/** A message from a content script, tagged with whether it came from the top frame. */
export type FromContent = (ContentScriptMessage | PageShownMessage) & { isTop: boolean };
