import { describe, expect, it } from 'vitest';
import { badgeText, badgeTitle, emptyRecord, entryFor, handledCount, withEntry } from '../../src/tab-record';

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

describe('badge', () => {
  it('is empty when nothing was handled', () => {
    expect(badgeText(emptyRecord())).toBe('');
    expect(badgeTitle(emptyRecord())).toBe('No Cookie Banners: no banner on this page');
  });

  it('counts handled banners and lists every entry, failures included', () => {
    const record = [
      { cmp: 'onetrust', outcome: 'clicked' as const, clicks: 1, url, at: 1 },
      { cmp: 'trustarc', outcome: 'failed' as const, clicks: 0, url, at: 2 },
      { cmp: 'cosmetic', outcome: 'hidden' as const, clicks: 0, url, at: 3 },
    ].reduce(withEntry, emptyRecord());

    expect(handledCount(record)).toBe(2);
    expect(badgeText(record)).toBe('2');
    expect(badgeTitle(record)).toBe(
      'No Cookie Banners: handled 2 on this page\nclicked: onetrust\nfailed: trustarc\nhidden: cosmetic',
    );
  });

  it('shows no count when every banner found was missed', () => {
    const record = withEntry(emptyRecord(), { cmp: 'x', outcome: 'failed', clicks: 0, url, at: 1 });
    expect(badgeText(record)).toBe('');
  });
});
