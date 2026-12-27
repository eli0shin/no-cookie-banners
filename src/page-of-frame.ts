/**
 * The top-level document (page) a subframe belongs to. A tab in Chrome can hold several pages at once
 * (shown, prerendering, cached), so the tab alone doesn't say which.
 * Call it while the frame certainly exists: when it starts.
 */
export async function pageOfFrame(tabId: number, sender: chrome.runtime.MessageSender): Promise<string | undefined> {
  // Safari finds frames only by tab and frame id. It never says it is prerendering, so the page in the
  // tab's top frame is the one this frame just started in. Chrome always gives the lifecycle.
  if (sender.documentLifecycle === undefined) {
    const top = await chrome.webNavigation.getFrame({ tabId, frameId: 0 }).catch(() => null);
    return top?.documentId;
  }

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
