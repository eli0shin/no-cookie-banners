import { expect, serveFixtureAt, test } from './fixtures';

test('clicks a known consent platform banner away and counts it on the badge', async ({
  context,
  extension,
  origin,
}) => {
  const page = await context.newPage();
  const url = `${origin}/cookieyes.html`;
  await page.goto(url);

  await expect(page.locator('.cky-consent-container')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-clicked', 'reject-button');
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({
      badge: '1',
      record: { entries: [{ cmp: 'cookieyes', outcome: 'clicked', url }] },
    });
});

test('runs page-world snippets for rules that need them', async ({ context, extension, origin }) => {
  const page = await context.newPage();
  const url = `${origin}/testcmp.html`;
  await page.goto(url);

  // The rule's opt-out only clicks after its page-world check (EVAL_TESTCMP_STEP) returns true.
  await expect(page.locator('#privacy-test-page-cmp-test')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { results: { results: string[] } }).results.results)).toEqual([
    'button_clicked',
  ]);
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({
      badge: '1',
      record: { entries: [{ cmp: 'Test page CMP', outcome: 'clicked' }] },
    });
});

test('clicks the only button of a banner no rule knows', async ({ context, extension, origin }) => {
  const page = await context.newPage();
  const url = `${origin}/heuristic.html`;
  await page.goto(url);

  await expect(page.locator('#site-banner')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-clicked', 'accept');
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({
      badge: '1',
      record: { entries: [{ cmp: expect.stringMatching(/^HEURISTIC/), outcome: 'clicked' }] },
    });
});

test('starts a fresh record when the tab loads a new page', async ({ context, extension, origin }) => {
  const page = await context.newPage();
  await page.goto(`${origin}/cookieyes.html`);
  await expect.poll(async () => (await extension.tabState(`${origin}/cookieyes.html`)).badge).toBe('1');

  const url = `${origin}/no-banner.html`;
  await page.goto(url);
  await expect.poll(() => extension.tabState(url)).toMatchObject({ badge: '', record: { entries: [] } });
});

test('shows the record of a page restored by Back', async ({ context, extension, origin }) => {
  const page = await context.newPage();
  const bannerUrl = `${origin}/cookieyes.html`;
  await page.goto(bannerUrl);
  await expect.poll(async () => (await extension.tabState(bannerUrl)).badge).toBe('1');
  await page.evaluate(() => Object.assign(window, { beforeBack: true }));

  const plainUrl = `${origin}/no-banner.html`;
  await page.goto(plainUrl);
  await expect.poll(async () => (await extension.tabState(plainUrl)).badge).toBe('');

  await page.goBack({ waitUntil: 'commit' });
  // The page came back from the back/forward cache, so its content script didn't run again.
  expect(await page.evaluate(() => 'beforeBack' in window)).toBe(true);
  await expect
    .poll(() => extension.tabState(bannerUrl))
    .toMatchObject({
      badge: '1',
      record: { entries: [{ cmp: 'cookieyes', outcome: 'clicked', url: bannerUrl }] },
    });
});

test('records a banner handled in a frame on the frame’s page', async ({ context, extension, origin }) => {
  const page = await context.newPage();
  const url = `${origin}/frame-banner.html`;
  await page.goto(url);

  const frame = page.frameLocator('#consent-frame');
  await expect(frame.locator('body')).toHaveAttribute('data-action', 'reject');
  await expect(frame.locator('.ncmp__banner.ncmp__active')).toHaveCount(0);
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({
      badge: '1',
      record: {
        entries: [{ cmp: 'consentmanager-ncmp', outcome: 'clicked', url: expect.stringContaining('ncmp-frame') }],
      },
    });
});

test('clicks again when a site drops the first click on its banner', async ({ context, extension }) => {
  const url = 'https://www.check24.de/';
  await serveFixtureAt(context, url, 'check24.html');
  const page = await context.newPage();
  await page.goto(url);

  await expect(page.locator('.c24-cookie-consent-wrapper')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-clicked', 'Nur notwendige Cookies');
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({ badge: '1', record: { entries: [{ cmp: 'check24-retry', outcome: 'clicked' }] } });
});

const consentWalls = [
  {
    site: 'https://www.lemonde.fr/',
    fixture: 'lemonde-wall.html',
    wall: '.gdpr-lmd-wall',
    cmp: 'lemonde-wall',
    clicked: 'acceptAll',
  },
  {
    site: 'https://www.corriere.it/',
    fixture: 'rcs-wall.html',
    wall: '.privacy-cp-wall',
    cmp: 'rcs-privacy-wall',
    clicked: 'privacy-cp-wall-accept',
  },
  {
    site: 'https://www.gazzetta.it/',
    fixture: 'rcs-wall.html',
    wall: '.privacy-cp-wall',
    cmp: 'rcs-privacy-wall',
    clicked: 'privacy-cp-wall-accept',
  },
  {
    site: 'https://www.wetter.com/',
    fixture: 'wetter-contentpass.html',
    wall: '#cmp-wetter',
    cmp: 'wetter-contentpass',
    clicked: 'cmp-btn-accept',
  },
];

for (const { site, fixture, wall, cmp, clicked } of consentWalls) {
  test(`accepts the consent wall on ${new URL(site).hostname}, whose other choice is to pay`, async ({
    context,
    extension,
  }) => {
    await serveFixtureAt(context, site, fixture);
    const page = await context.newPage();
    await page.goto(site);

    await expect(page.locator(wall)).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-clicked', clicked);
    await expect
      .poll(() => extension.tabState(site))
      .toMatchObject({ badge: '1', record: { entries: [{ cmp, outcome: 'clicked' }] } });
  });
}
