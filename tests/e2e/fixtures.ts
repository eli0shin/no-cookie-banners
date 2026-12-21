import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, chromium, type BrowserContext, type Worker } from '@playwright/test';
import type { TabRecord } from '../../src/tab-record';

const here = dirname(fileURLToPath(import.meta.url));
const extensionDir = join(here, '../../dist/unpacked');
const pagesDir = join(here, 'fixtures');

/** Serves the fixture pages over HTTP, since the extension runs on http and https pages only. */
async function servePages(): Promise<{ server: Server; origin: string }> {
  const server = createServer(async (request, response) => {
    const name = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1);
    if (!/^[\w-]+\.html$/.test(name)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(join(pagesDir, name));
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { server, origin: `http://localhost:${port}` };
}

export interface ExtensionView {
  /** The badge text and per-tab record for the tab showing `url`. */
  tabState(url: string): Promise<{ badge: string; record: TabRecord | undefined }>;
}

export const test = base.extend<{ context: BrowserContext; extension: ExtensionView }, { origin: string }>({
  origin: [
    async ({}, use) => {
      const { server, origin } = await servePages();
      await use(origin);
      await new Promise((resolve) => server.close(resolve));
    },
    { scope: 'worker' },
  ],

  context: async ({}, use) => {
    if (!existsSync(join(extensionDir, 'manifest.json'))) {
      throw new Error('dist/unpacked is missing: run `npm run build` before the end-to-end tests');
    }
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${extensionDir}`, `--load-extension=${extensionDir}`],
    });
    await use(context);
    await context.close();
  },

  extension: async ({ context }, use) => {
    const worker: Worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use({
      tabState: (url) =>
        worker.evaluate(async (pageUrl) => {
          const [tab] = await chrome.tabs.query({ url: pageUrl });
          if (tab?.id === undefined) throw new Error(`no tab shows ${pageUrl}`);
          const key = `tab-${tab.id}`;
          const record = (await chrome.storage.session.get(key))[key] as TabRecord | undefined;
          return { badge: await chrome.action.getBadgeText({ tabId: tab.id }), record };
        }, url),
    });
  },
});

export const expect = test.expect;
