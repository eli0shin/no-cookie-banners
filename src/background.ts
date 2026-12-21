import { evalSnippets, type EvalMessage } from '@duckduckgo/autoconsent';
import { initResponse } from './init-response';
import type { FromContent, ToContent } from './messages';
import {
  badgeText,
  badgeTitle,
  entryFor,
  pageShown,
  pageStarted,
  shownPage,
  withEntry,
  type TabState,
} from './tab-record';
import { readTab, removeTab, writeTab } from './tab-store';

type Sender = chrome.runtime.MessageSender;

/**
 * Replies go to the sending document rather than its frame id: a prerendered page's frame id
 * changes when it is shown, its document id doesn't.
 */
function sendToFrame(tabId: number, sender: Sender, message: ToContent): void {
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

async function showPage(tabId: number, tab: TabState): Promise<void> {
  const page = shownPage(tab);
  await Promise.all([
    chrome.action.setBadgeText({ tabId, text: badgeText(page) }),
    chrome.action.setTitle({ tabId, title: badgeTitle(page) }),
  ]);
}

// Updates to a tab's state run one at a time, so results from several frames don't overwrite each other.
const pendingUpdates = new Map<number, Promise<void>>();

function updateTab(tabId: number, change: (tab: TabState) => TabState): void {
  const previous = pendingUpdates.get(tabId) ?? Promise.resolve();
  const next = previous
    .then(async () => {
      const tab = change(await readTab(tabId));
      await writeTab(tabId, tab);
      // Chrome clears the badge whenever the tab shows another page, so redraw it on every update.
      if (tab.shown !== undefined) await showPage(tabId, tab);
    })
    .catch(() => {
      // The tab closed while its state was being updated.
    });
  pendingUpdates.set(tabId, next);
  void next.finally(() => {
    if (pendingUpdates.get(tabId) === next) pendingUpdates.delete(tabId);
  });
}

/**
 * The top-level document (page) a subframe belongs to, found by walking up its parent frames. A tab can
 * hold several pages at once (shown, prerendering, cached), so the tab alone doesn't say which.
 * Call it while the frame certainly exists: when it starts.
 */
async function pageOfFrame(sender: Sender): Promise<string | undefined> {
  let documentId = sender.documentId;
  // Frames nest only so deep; the bound guards against a loop.
  for (let depth = 0; documentId && depth < 64; depth++) {
    const frame = await chrome.webNavigation.getFrame({ documentId }).catch(() => null);
    if (!frame) return undefined;
    if (!frame.parentDocumentId) return documentId;
    documentId = frame.parentDocumentId;
  }
  return undefined;
}

void chrome.action.setBadgeBackgroundColor({ color: '#1f6f4a' });

chrome.runtime.onMessage.addListener((message: FromContent, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return;

  switch (message.type) {
    case 'init': {
      const { documentId } = sender;
      // A new page in the top frame starts a fresh record.
      if (message.isTop && documentId) {
        updateTab(tabId, (tab) => pageStarted(tab, documentId, sender.documentLifecycle === 'prerender'));
      }
      sendToFrame(tabId, sender, initResponse(sender.url ?? message.url, message.isTop));
      // Look up the frame’s page now: by the time its results arrive, the site may have removed the frame.
      if (!message.isTop) {
        void pageOfFrame(sender).then((page) => {
          if (page) sendToFrame(tabId, sender, { type: 'framePage', page });
        });
      }
      break;
    }
    case 'pageShown': {
      const { documentId } = sender;
      if (message.isTop && documentId) updateTab(tabId, (tab) => pageShown(tab, documentId));
      break;
    }
    case 'eval':
      void evalSnippet(tabId, sender, message);
      break;
    default: {
      const entry = entryFor(message, Date.now());
      if (!entry) break;
      const page = message.isTop ? sender.documentId : message.page;
      if (page) updateTab(tabId, (tab) => withEntry(tab, page, entry));
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  // Remove the state after any update still in flight, so that update can't write it back.
  const previous = pendingUpdates.get(tabId) ?? Promise.resolve();
  pendingUpdates.delete(tabId);
  void previous.then(() => removeTab(tabId));
});
