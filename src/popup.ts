import { handledCount, shownPage, type BannerEntry } from './tab-record';
import { readTab } from './tab-store';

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

  // The extension can read the URL only of http and https pages, which are the pages it runs on.
  if (!/^https?:/.test(tab.url ?? '')) {
    summary.textContent = 'No Cookie Banners doesn’t run on this page';
    return;
  }

  const page = shownPage(await readTab(tab.id));
  const count = handledCount(page);
  summary.textContent =
    page.entries.length === 0
      ? 'No cookie banner on this page'
      : `Handled ${count} cookie banner${count === 1 ? '' : 's'} on this page`;
  list.replaceChildren(...page.entries.map(entryItem));
}

void render();
