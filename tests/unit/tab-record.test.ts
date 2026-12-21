import { describe, expect, it } from 'vitest';
import {
  MAX_PAGES,
  MAX_PRERENDERS,
  badgeText,
  badgeTitle,
  emptyTab,
  entryFor,
  handledCount,
  pageShown,
  pageStarted,
  shownPage,
  withEntry,
  type BannerEntry,
  type PageRecord,
} from '../../src/tab-record';

const url = 'https://example.com/';

describe('entryFor', () => {
  it('records a clicked banner when autoconsent finishes with a clicking rule', () => {
    const entry = entryFor(
      { type: 'autoconsentDone', cmp: 'onetrust', isCosmetic: false, url, duration: 120, totalClicks: 2 },
      1000,
    );
    expect(entry).toEqual({ cmp: 'onetrust', outcome: 'clicked', clicks: 2, url, at: 1000 });
  });

  it('records a hidden banner when autoconsent finishes with a cosmetic rule', () => {
    const entry = entryFor(
      { type: 'autoconsentDone', cmp: 'some-cosmetic', isCosmetic: true, url, duration: 10, totalClicks: 0 },
      1000,
    );
    expect(entry?.outcome).toBe('hidden');
  });

  it('records a failure when an opt-out fails', () => {
    const entry = entryFor(
      { type: 'optOutResult', cmp: 'trustarc', result: false, scheduleSelfTest: false, url },
      1000,
    );
    expect(entry).toEqual({ cmp: 'trustarc', outcome: 'failed', clicks: 0, url, at: 1000 });
  });

  it('ignores a successful opt-out, which autoconsentDone reports', () => {
    expect(entryFor({ type: 'optOutResult', cmp: 'x', result: true, scheduleSelfTest: false, url }, 1)).toBeNull();
  });

  it('ignores messages that are not results', () => {
    expect(entryFor({ type: 'popupFound', cmp: 'x', url }, 1)).toBeNull();
    expect(entryFor({ type: 'cmpDetected', cmp: 'x', url }, 1)).toBeNull();
  });
});

const entry = (cmp: string, outcome: BannerEntry['outcome'] = 'clicked'): BannerEntry => ({
  cmp,
  outcome,
  clicks: outcome === 'clicked' ? 1 : 0,
  url,
  at: 1,
});
const page = (...entries: BannerEntry[]): PageRecord => ({ documentId: 'doc', entries });

describe('pages in a tab', () => {
  it('starts a fresh record for each page the tab loads', () => {
    let tab = pageStarted(emptyTab(), 'a', false);
    tab = withEntry(tab, 'a', entry('onetrust'));
    tab = pageStarted(tab, 'b', false);
    expect(shownPage(tab)).toEqual({ documentId: 'b', entries: [] });
  });

  it('shows the kept record again when Back restores a page', () => {
    let tab = withEntry(pageStarted(emptyTab(), 'a', false), 'a', entry('onetrust'));
    tab = pageShown(pageStarted(tab, 'b', false), 'a');
    expect(shownPage(tab).entries.map((e) => e.cmp)).toEqual(['onetrust']);
  });

  it('keeps the shown record while another page prerenders, and shows its record once it activates', () => {
    let tab = withEntry(pageStarted(emptyTab(), 'a', false), 'a', entry('onetrust'));
    tab = withEntry(pageStarted(tab, 'p', true), 'p', entry('cookieyes'));
    expect(shownPage(tab).entries.map((e) => e.cmp)).toEqual(['onetrust']);
    expect(tab.prerendering).toEqual(['p']);

    tab = pageShown(tab, 'p');
    expect(shownPage(tab).entries.map((e) => e.cmp)).toEqual(['cookieyes']);
    expect(tab.prerendering).toEqual([]);
  });

  it('keeps each of several prerendering pages’ records apart', () => {
    let tab = pageStarted(emptyTab(), 'a', false);
    tab = pageStarted(tab, 'p1', true);
    tab = pageStarted(tab, 'p2', true);
    tab = withEntry(tab, 'p1', entry('sourcepoint-frame'));

    expect(shownPage(pageShown(tab, 'p1')).entries.map((e) => e.cmp)).toEqual(['sourcepoint-frame']);
    expect(shownPage(pageShown(tab, 'p2')).entries).toEqual([]);
  });

  it('tracks at most MAX_PRERENDERS prerendering pages, dropping the oldest', () => {
    let tab = pageStarted(emptyTab(), 'a', false);
    for (let i = 0; i <= MAX_PRERENDERS; i++) tab = pageStarted(tab, `p${i}`, true);
    expect(tab.prerendering).toHaveLength(MAX_PRERENDERS);
    expect(tab.prerendering).not.toContain('p0');
  });

  it('keeps at most MAX_PAGES records, always keeping the shown and every prerendering page', () => {
    let tab = pageStarted(emptyTab(), 'first', false);
    for (let i = 0; i < MAX_PRERENDERS; i++) tab = pageStarted(tab, `prerender${i}`, true);
    for (let i = 0; i < MAX_PAGES + 5; i++) tab = pageStarted(tab, `p${i}`, false);
    tab = pageShown(tab, 'first');
    expect(tab.pages).toHaveLength(MAX_PAGES);
    expect(tab.pages.map((p) => p.documentId)).toEqual(expect.arrayContaining(['first', ...tab.prerendering]));
    expect(tab.prerendering).toHaveLength(MAX_PRERENDERS);
  });

  it('drops entries for a page the tab no longer keeps', () => {
    const tab = pageStarted(emptyTab(), 'a', false);
    expect(withEntry(tab, 'gone', entry('x'))).toEqual(tab);
  });
});

describe('badge', () => {
  it('is empty when nothing was handled', () => {
    expect(badgeText(page())).toBe('');
    expect(badgeTitle(page())).toBe('No Cookie Banners: no banner on this page');
  });

  it('counts handled banners and lists every entry, failures included', () => {
    const record = page(entry('onetrust'), entry('trustarc', 'failed'), entry('cosmetic', 'hidden'));

    expect(handledCount(record)).toBe(2);
    expect(badgeText(record)).toBe('2');
    expect(badgeTitle(record)).toBe(
      'No Cookie Banners: handled 2 on this page\nclicked: onetrust\nfailed: trustarc\nhidden: cosmetic',
    );
  });

  it('shows no count when every banner found was missed', () => {
    expect(badgeText(page(entry('x', 'failed')))).toBe('');
  });
});
