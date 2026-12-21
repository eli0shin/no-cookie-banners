import { handledCount, type BannerEntry } from './tab-record';
import { readRecord } from './tab-store';

function entryItem(entry: BannerEntry): HTMLLIElement {
  const item = document.createElement('li');
  const outcome = document.createElement('span');
  outcome.className = `outcome ${entry.outcome}`;
  outcome.textContent = entry.outcome;
  const url = document.createElement('div');
  url.className = 'url';
  url.textContent = entry.url;
  item.append(outcome, ` ${entry.cmp}`, url);
  return item;
}

async function render(): Promise<void> {
  const summary = document.getElementById('summary');
  const list = document.getElementById('entries');
  if (!summary || !list) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return;

  const record = await readRecord(tab.id);
  const count = handledCount(record);
  summary.textContent =
    record.entries.length === 0
      ? 'No cookie banner on this page'
      : `Handled ${count} cookie banner${count === 1 ? '' : 's'} on this page`;
  list.replaceChildren(...record.entries.map(entryItem));
}

void render();
