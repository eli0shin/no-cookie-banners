import type { ContentScriptMessage } from '@duckduckgo/autoconsent';

/** An autoconsent message from a content script, tagged with whether it came from the top frame. */
export type FromContent = ContentScriptMessage & { isTop: boolean };
