import { evalSnippets, type BackgroundMessage, type EvalMessage } from '@duckduckgo/autoconsent';
import { initResponse } from './init-response';
import type { FromContent } from './messages';
import { badgeText, badgeTitle, emptyRecord, entryFor, withEntry, type TabRecord } from './tab-record';
import { readRecord, removeRecord, writeRecord } from './tab-store';

type Sender = chrome.runtime.MessageSender;

/**
 * Replies go to the sending document rather than its frame id: a prerendered page's frame id
 * changes when it is shown, its document id doesn't.
 */
function sendToFrame(tabId: number, sender: Sender, message: BackgroundMessage): void {
  const options = sender.documentId ? { documentId: sender.documentId } : { frameId: sender.frameId ?? 0 };
  chrome.tabs.sendMessage(tabId, message, options).catch(() => {
    // The frame navigated away or closed before the reply arrived.
  });
}

/**
 * Runs one of autoconsent's bundled page-world snippets, picked by id. Code sent in the message is
 * never run, so the extension runs no remote code.
 */
async function evalSnippet(tabId: number, sender: Sender, message: EvalMessage): Promise<void> {
  const snippet = message.snippetId ? evalSnippets[message.snippetId] : undefined;
  let result = false;
  if (snippet) {
    const target = sender.documentId
      ? { tabId, documentIds: [sender.documentId] }
      : { tabId, frameIds: [sender.frameId ?? 0] };
    try {
      const [injection] = await chrome.scripting.executeScript({ target, world: 'MAIN', func: snippet });
      result = Boolean(injection?.result);
    } catch {
      // The frame went away, or the page blocks script injection.
    }
  }
  sendToFrame(tabId, sender, { type: 'evalResp', id: message.id, result });
}

async function showRecord(tabId: number, record: TabRecord): Promise<void> {
  await Promise.all([
    chrome.action.setBadgeText({ tabId, text: badgeText(record) }),
    chrome.action.setTitle({ tabId, title: badgeTitle(record) }),
  ]);
}

// Record updates for a tab run one at a time, so results from several frames don't overwrite each other.
const pendingUpdates = new Map<number, Promise<void>>();

function updateRecord(tabId: number, change: (record: TabRecord) => TabRecord): void {
  const previous = pendingUpdates.get(tabId) ?? Promise.resolve();
  const next = previous
    .then(async () => {
      const record = change(await readRecord(tabId));
      await writeRecord(tabId, record);
      await showRecord(tabId, record);
    })
    .catch(() => {
      // The tab closed while the record was being updated.
    });
  pendingUpdates.set(tabId, next);
  void next.finally(() => {
    if (pendingUpdates.get(tabId) === next) pendingUpdates.delete(tabId);
  });
}

void chrome.action.setBadgeBackgroundColor({ color: '#1f6f4a' });

chrome.runtime.onMessage.addListener((message: FromContent, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return;

  switch (message.type) {
    case 'init':
      // A new page in the top frame starts a fresh record for the tab.
      if (message.isTop) updateRecord(tabId, emptyRecord);
      sendToFrame(tabId, sender, initResponse(sender.url ?? message.url, message.isTop));
      break;
    case 'eval':
      void evalSnippet(tabId, sender, message);
      break;
    default: {
      const entry = entryFor(message, Date.now());
      if (entry) updateRecord(tabId, (record) => withEntry(record, entry));
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  // Remove the record after any update still in flight, so that update can't write it back.
  const previous = pendingUpdates.get(tabId) ?? Promise.resolve();
  pendingUpdates.delete(tabId);
  void previous.then(() => removeRecord(tabId));
});
