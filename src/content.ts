import AutoConsent, { type BackgroundMessage, type ContentScriptMessage } from '@duckduckgo/autoconsent';
import type { FromContent, PageShownMessage } from './messages';

// A prerendered page is a top frame without frame id 0, so the frame tells the worker itself.
const isTop = window === window.top;

async function send(message: ContentScriptMessage | PageShownMessage): Promise<void> {
  const tagged: FromContent = { ...message, isTop };
  try {
    await chrome.runtime.sendMessage(tagged);
  } catch {
    // The extension was reloaded or updated, so this frame's script is orphaned.
  }
}

const consent = new AutoConsent(async (message: ContentScriptMessage) => {
  // Reports are progress snapshots for autoconsent's devtools panel; nothing here uses them.
  if (message.type !== 'report') await send(message);
});

chrome.runtime.onMessage.addListener((message: BackgroundMessage) => {
  void consent.receiveMessageCallback(message);
});

if (isTop) {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) void send({ type: 'pageShown' });
  });
  document.addEventListener('prerenderingchange', () => void send({ type: 'pageShown' }));
}
