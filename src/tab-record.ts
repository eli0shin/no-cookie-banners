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

/** What this extension did with cookie banners on the page currently loaded in one tab. */
export interface TabRecord {
  entries: BannerEntry[];
}

export function emptyRecord(): TabRecord {
  return { entries: [] };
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

export function withEntry(record: TabRecord, entry: BannerEntry): TabRecord {
  return { entries: [...record.entries, entry] };
}

export function handledCount(record: TabRecord): number {
  return record.entries.filter((entry) => entry.outcome !== 'failed').length;
}

/** Toolbar badge: the number of banners handled on this page, or nothing. */
export function badgeText(record: TabRecord): string {
  const count = handledCount(record);
  return count > 0 ? String(count) : '';
}

/** Toolbar tooltip naming each banner handled or missed on this page. */
export function badgeTitle(record: TabRecord): string {
  if (record.entries.length === 0) return 'No Cookie Banners: no banner on this page';
  const lines = record.entries.map((entry) => `${entry.outcome}: ${entry.cmp}`);
  return [`No Cookie Banners: handled ${handledCount(record)} on this page`, ...lines].join('\n');
}
