// Renders the app icon from the extension's: `node ios/render-icon.mjs`. iOS rounds the corners itself, so
// the green background fills the square. Needs Playwright's Chromium (`npx playwright install chromium`).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const icon = readFileSync(join(here, '../src/icons/icon.svg'), 'utf8').replace(
  'viewBox="0 0 128 128"',
  'viewBox="8 8 112 112"',
);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
await page.setContent(`<style>body { margin: 0; background: #1f6f4a } svg { display: block }</style>${icon}`);
await page.screenshot({ path: join(here, 'App/Assets.xcassets/AppIcon.appiconset/icon-1024.png') });
await browser.close();
