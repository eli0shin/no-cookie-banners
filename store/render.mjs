// Renders the Chrome Web Store images from the HTML pages beside this script: `node store/render.mjs`.
// Needs Playwright's Chromium (`npx playwright install chromium`).
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const images = [
  { page: 'screenshot.html', image: 'screenshot.png', width: 1280, height: 800 },
  { page: 'promo-tile.html', image: 'promo-tile.png', width: 440, height: 280 },
];

const browser = await chromium.launch();
for (const { page: name, image, width, height } of images) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(pathToFileURL(join(here, name)).href);
  await page.screenshot({ path: join(here, image) });
  await page.close();
  console.log(`Rendered store/${image}`);
}
await browser.close();
