import { afterEach, describe, expect, it, vi } from 'vitest';
import { pageOfFrame } from '../../src/page-of-frame';

function stubGetFrame(getFrame: (details: object) => Promise<object | null>) {
  vi.stubGlobal('chrome', { webNavigation: { getFrame } });
}

afterEach(() => vi.unstubAllGlobals());

describe('in Chrome', () => {
  const sender = { documentId: 'inner', frameId: 7, documentLifecycle: 'active' } as chrome.runtime.MessageSender;

  it('walks up the parent documents to the page', async () => {
    const parents: Record<string, string | undefined> = { inner: 'outer', outer: 'page', page: undefined };
    stubGetFrame(async (details) => ({ parentDocumentId: parents[(details as { documentId: string }).documentId] }));
    expect(await pageOfFrame(1, sender)).toBe('page');
  });

  it('names no page when the frame is already gone', async () => {
    stubGetFrame(async () => null);
    expect(await pageOfFrame(1, sender)).toBeUndefined();
  });
});

describe('in Safari, which finds frames only by tab and frame id', () => {
  const sender = { documentId: 'inner', frameId: 34359738369 } as chrome.runtime.MessageSender;

  it('names the page in the tab’s top frame', async () => {
    stubGetFrame((details) => {
      if (!('tabId' in details && 'frameId' in details)) throw new Error('missing required keys');
      return Promise.resolve(details.tabId === 1 && details.frameId === 0 ? { documentId: 'page' } : null);
    });
    expect(await pageOfFrame(1, sender)).toBe('page');
  });

  it('names no page when the tab is gone', async () => {
    stubGetFrame(() => Promise.reject(new Error('tab not found')));
    expect(await pageOfFrame(1, sender)).toBeUndefined();
  });
});
