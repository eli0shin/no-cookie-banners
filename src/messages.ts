import type { BackgroundMessage, ContentScriptMessage } from '@duckduckgo/autoconsent';

/**
 * The top frame tells the worker its page became the shown one without loading again: restored from
 * the back/forward cache, or a prerendered page activated. Content scripts don't run again then.
 */
export interface PageShownMessage {
  type: 'pageShown';
}

/**
 * The worker tells a subframe which page (top-level document) it belongs to, looked up when the frame
 * starts. Its results then name that page, even if the site removes the frame right after the click.
 */
export interface FramePageMessage {
  type: 'framePage';
  page: string;
}

/**
 * A message from a content script, tagged with whether it came from the top frame and, for a subframe,
 * the page it belongs to once the worker has said.
 */
export type FromContent = (ContentScriptMessage | PageShownMessage) & { isTop: boolean; page?: string };

export type ToContent = BackgroundMessage | FramePageMessage;
