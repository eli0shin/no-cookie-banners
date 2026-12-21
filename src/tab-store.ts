import { emptyTab, type TabState } from './tab-record';

/** Per-tab state lives in session storage, so it survives the service worker stopping. */
export function storageKey(tabId: number): string {
  return `tab-${tabId}`;
}

export async function readTab(tabId: number): Promise<TabState> {
  const key = storageKey(tabId);
  const stored = (await chrome.storage.session.get(key))[key] as TabState | undefined;
  return { ...emptyTab(), ...stored };
}

export async function writeTab(tabId: number, tab: TabState): Promise<void> {
  await chrome.storage.session.set({ [storageKey(tabId)]: tab });
}

export async function removeTab(tabId: number): Promise<void> {
  await chrome.storage.session.remove(storageKey(tabId));
}
