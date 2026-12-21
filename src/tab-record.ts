import type { ContentScriptMessage } from '@duckduckgo/autoconsent';

/** What happened to one cookie banner: clicked away, hidden with CSS, or found but not dismissed. */
export type BannerOutcome = 'clicked' | 'hidden' | 'failed';

export interface BannerEntry {
  /** The autoconsent rule that matched, such as `onetrust` or `HEURISTIC-ACCEPT`. */
  cmp: string;
  outcome: BannerOutcome;
  clicks: number;
  /** URL of the frame the banner was in. */
  url: string;
  /** When it happened, in ms since the epoch. */
  at: number;
}

/** What this extension did with cookie banners on one page (one top-level document). */
export interface PageRecord {
  /** Chrome's documentId of the page's top frame. */
  documentId: string;
  entries: BannerEntry[];
}

/**
 * The pages one tab holds. A tab can hold several at once: the one shown, pages kept in the
 * back/forward cache, and a page being prerendered. Only the shown page's record is displayed.
 */
export interface TabState {
  /** The page shown in the tab. */
  shown?: string;
  /** Pages Chrome is prerendering in the tab, not yet shown, oldest first. */
  prerendering: string[];
  /** Records, most recently started or shown last. */
  pages: PageRecord[];
}

/** Prerendering pages tracked per tab: Chrome prerenders at most 10 at once, dropping the oldest. */
export const MAX_PRERENDERS = 10;

/** Records kept per tab: the shown page, every prerender, and pages in the back/forward cache. */
export const MAX_PAGES = 20;

export function emptyTab(): TabState {
  return { prerendering: [], pages: [] };
}

/** The record of the page shown in the tab, or an empty one. */
export function shownPage(tab: TabState): PageRecord {
  return tab.pages.find((page) => page.documentId === tab.shown) ?? { documentId: tab.shown ?? '', entries: [] };
}

function keepRecent(tab: TabState, pages: PageRecord[]): PageRecord[] {
  const keep = new Set([tab.shown, ...tab.prerendering]);
  let excess = pages.length - MAX_PAGES;
  return pages.filter((page) => {
    if (excess > 0 && !keep.has(page.documentId)) {
      excess -= 1;
      return false;
    }
    return true;
  });
}

/** A page started loading in the tab's top frame, shown or prerendering. Its record starts empty. */
export function pageStarted(tab: TabState, documentId: string, prerendering: boolean): TabState {
  const others = tab.prerendering.filter((id) => id !== documentId);
  const next: TabState = prerendering
    ? { ...tab, prerendering: [...others, documentId].slice(-MAX_PRERENDERS) }
    : { ...tab, shown: documentId, prerendering: others };
  const pages = [...tab.pages.filter((page) => page.documentId !== documentId), { documentId, entries: [] }];
  return { ...next, pages: keepRecent(next, pages) };
}

/** A page already started became the shown one: restored by Back or Forward, or a prerender activated. */
export function pageShown(tab: TabState, documentId: string): TabState {
  const page = tab.pages.find((candidate) => candidate.documentId === documentId) ?? { documentId, entries: [] };
  const next: TabState = {
    ...tab,
    shown: documentId,
    prerendering: tab.prerendering.filter((id) => id !== documentId),
  };
  const pages = [...tab.pages.filter((candidate) => candidate.documentId !== documentId), page];
  return { ...next, pages: keepRecent(next, pages) };
}

/** Adds an entry to one page's record. Entries for pages the tab no longer keeps are dropped. */
export function withEntry(tab: TabState, documentId: string, entry: BannerEntry): TabState {
  return {
    ...tab,
    pages: tab.pages.map((page) =>
      page.documentId === documentId ? { ...page, entries: [...page.entries, entry] } : page,
    ),
  };
}

/**
 * The record entry an autoconsent message stands for, or null if it isn't a result.
 * `autoconsentDone` means a banner was dismissed; a failed `optOutResult` means one was found but stayed.
 */
export function entryFor(message: ContentScriptMessage, at: number): BannerEntry | null {
  switch (message.type) {
    case 'autoconsentDone':
      return {
        cmp: message.cmp,
        outcome: message.isCosmetic ? 'hidden' : 'clicked',
        clicks: message.totalClicks,
        url: message.url,
        at,
      };
    case 'optOutResult':
      if (message.result) return null;
      return { cmp: message.cmp, outcome: 'failed', clicks: 0, url: message.url, at };
    default:
      return null;
  }
}

export function handledCount(page: PageRecord): number {
  return page.entries.filter((entry) => entry.outcome !== 'failed').length;
}

/** Toolbar badge: the number of banners handled on this page, or nothing. */
export function badgeText(page: PageRecord): string {
  const count = handledCount(page);
  return count > 0 ? String(count) : '';
}

/** Toolbar tooltip naming each banner handled or missed on this page. */
export function badgeTitle(page: PageRecord): string {
  if (page.entries.length === 0) return 'No Cookie Banners: no banner on this page';
  const lines = page.entries.map((entry) => `${entry.outcome}: ${entry.cmp}`);
  return [`No Cookie Banners: handled ${handledCount(page)} on this page`, ...lines].join('\n');
}
