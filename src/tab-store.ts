import { emptyRecord, type TabRecord } from './tab-record';

/** Per-tab records live in session storage, so they survive the service worker stopping. */
export function storageKey(tabId: number): string {
  return `tab-${tabId}`;
}

export async function readRecord(tabId: number): Promise<TabRecord> {
  const key = storageKey(tabId);
  const stored = (await chrome.storage.session.get(key))[key] as TabRecord | undefined;
  return stored ?? emptyRecord();
}

export async function writeRecord(tabId: number, record: TabRecord): Promise<void> {
  await chrome.storage.session.set({ [storageKey(tabId)]: record });
}

export async function removeRecord(tabId: number): Promise<void> {
  await chrome.storage.session.remove(storageKey(tabId));
}
