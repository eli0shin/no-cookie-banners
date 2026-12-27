import type { TabState } from '../../src/tab-record';
import { expect, test } from './fixtures';

/** Contrast that WCAG AA asks of normal text. */
const READABLE = 4.5;

const tab: TabState = {
  shown: 'page',
  prerendering: [],
  pages: [
    {
      documentId: 'page',
      entries: [
        { cmp: 'onetrust', outcome: 'clicked', clicks: 1, url: 'https://shop.example/', at: 1 },
        { cmp: 'trustarc', outcome: 'failed', clicks: 0, url: 'https://shop.example/', at: 2 },
      ],
    },
  ],
};

// Safari puts the popup's title above it, black in light mode and white in dark mode, on the page's own background.
for (const [colorScheme, safariTitle] of [
  ['light', 'rgb(0, 0, 0)'],
  ['dark', 'rgb(255, 255, 255)'],
] as const) {
  test(`the popup and Safari’s title above it can be read in ${colorScheme} mode`, async ({ context }) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await worker.evaluate((state) => chrome.storage.session.set({ 'tab-1': state }), tab);

    const popup = await context.newPage();
    await popup.emulateMedia({ colorScheme });
    // Opened in a tab, the popup would describe itself, so tell it that another tab is the active one.
    await popup.addInitScript(() => {
      chrome.tabs.query = (() => Promise.resolve([{ id: 1, url: 'https://shop.example/' }])) as never;
    });
    await popup.goto(new URL('popup.html', worker.url()).href);
    await expect(popup.locator('#summary')).toHaveText('Handled 1 cookie banner on this page');

    const contrasts = await popup.evaluate((title) => {
      const luminance = (color: string): number => {
        const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).map((part) => {
          const value = Number(part) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // The popup sets no background, so it gets the browser's, which the Canvas color stands for.
      const page = document.createElement('div');
      page.style.backgroundColor = 'Canvas';
      document.body.append(page);
      const background = luminance(getComputedStyle(page).backgroundColor);
      const contrast = (color: string): number => {
        const text = luminance(color);
        return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
      };
      const of = (selector: string) => contrast(getComputedStyle(document.querySelector(selector)!).color);
      return {
        safariTitle: contrast(title),
        summary: of('#summary'),
        rule: of('li'),
        failed: of('.outcome.failed'),
        url: of('.url'),
      };
    }, safariTitle);

    for (const [text, contrast] of Object.entries(contrasts)) {
      expect(contrast, `contrast of ${text}`).toBeGreaterThanOrEqual(READABLE);
    }
  });
}
