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
  {
    site: 'https://www.wetter.com/deutschland/',
    fixture: 'wetter-overlay.html',
    wall: '#wall',
    cmp: 'wetter-contentpass',
    clicked: 'Akzeptieren und weiter',
  },
  {
    site: 'https://www.repubblica.it/',
    fixture: 'gedi-wall.html',
    wall: '#iubenda-cs-banner',
    cmp: 'gedi-cookie-wall',
    clicked: 'accept',
  },
  {
    site: 'https://www.lastampa.it/',
    fixture: 'gedi-wall.html',
    wall: '#iubenda-cs-banner',
    cmp: 'gedi-cookie-wall',
    clicked: 'accept',
  },
];

for (const { site, fixture, wall, cmp, clicked } of consentWalls) {
  test(`accepts the consent wall on ${site}, whose other choice is to pay`, async ({ context, extension }) => {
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

const siteBanners = [
  {
    title: 'accepts Le Figaro’s banner, since refusing leads to a login page',
    site: 'https://www.lefigaro.fr/',
    fixture: 'lefigaro-appconsent.html',
    banner: '#consent-window',
    cmp: 'lefigaro-appconsent',
    clicked: 'Accept all',
  },
  {
    title: 'keeps pressing Reject on iubenda.com until its banner goes',
    site: 'https://www.iubenda.com/en/',
    fixture: 'iubenda-site.html',
    banner: 'tb-banner-wrapper',
    cmp: 'iubenda-site',
    clicked: 'Reject',
  },
  {
    title: 'accepts Il Fatto Quotidiano’s banner, though its wall is in the page too',
    site: 'https://www.ilfattoquotidiano.it/',
    fixture: 'ilfatto-wall.html',
    banner: '#cl-consent',
    cmp: 'ilfatto-consent',
    clicked: 'b_agree',
  },
  {
    title: 'rejects optional cookies in IKEA’s banner',
    site: 'https://www.ikea.com/de/de/',
    fixture: 'ikea-consent.html',
    banner: 'ikea-cookie-consent',
    cmp: 'ikea-cookie-consent',
    clicked: 'rejectOptional',
  },
  {
    title: 'accepts the dialog on adidas.com',
    site: 'https://www.adidas.com/us',
    fixture: 'adidas-modal.html',
    banner: '.cookie-consent-modal',
    cmp: 'adidas-consent-modal',
    clicked: 'Accept All',
  },
  {
    title: 'closes The Verge’s privacy notice, which ignores early clicks',
    site: 'https://www.theverge.com/',
    fixture: 'theverge-notice.html',
    banner: 'aside',
    cmp: 'theverge-privacy-notice',
    clicked: 'dismiss',
  },
];

for (const { title, site, fixture, banner, cmp, clicked } of siteBanners) {
  test(title, async ({ context, extension }) => {
    await serveFixtureAt(context, site, fixture);
    // Le Figaro’s banner script; the rule only needs its address.
    await context.route('https://cdn.appconsent.io/**', (route) => route.fulfill({ status: 404 }));
    const page = await context.newPage();
    await page.goto(site);

    await expect(page.locator('body')).toHaveAttribute('data-clicked', clicked, { timeout: 15_000 });
    await expect(page.locator(banner)).toHaveCount(0);
    await expect
      .poll(() => extension.tabState(site))
      .toMatchObject({ badge: '1', record: { entries: [{ cmp, outcome: 'clicked' }] } });
  });
}

test('accepts the wall that an earlier refusal brings up on repubblica.it', async ({ context, extension }) => {
  const url = 'https://www.repubblica.it/?refused';
  await serveFixtureAt(context, url, 'gedi-wall.html');
  const page = await context.newPage();
  await page.goto(url);

  await expect(page.locator('body')).toHaveAttribute('data-clicked', 'wall-accept');
  await expect(page.locator('.cookiewall')).toBeHidden();
  await expect
    .poll(() => extension.tabState(url))
    .toMatchObject({ badge: '1', record: { entries: [{ cmp: 'gedi-cookie-wall', outcome: 'clicked' }] } });
});

test('hides Il Fatto Quotidiano’s wall for good, though the page keeps opening it', async ({ context, extension }) => {
  const url = 'https://www.ilfattoquotidiano.it/?outside-europe';
  await serveFixtureAt(context, url, 'ilfatto-wall.html');
  const page = await context.newPage();
  await page.goto(url);

  await expect
    .poll(() => extension.tabState(url), { timeout: 15_000 })
    .toMatchObject({ badge: '1', record: { entries: [{ cmp: 'ilfatto-consent', outcome: 'clicked' }] } });
  await expect(page.locator('#fov-noconsent')).not.toHaveClass(/hidden/);
  await expect(page.locator('#fov-noconsent')).toBeHidden();
});

test('accepts heise’s banner in its frame, since its settings don’t let visitors refuse', async ({
  context,
  extension,
}) => {
  const url = 'https://www.heise.de/';
  const frameUrl = 'https://cmp.heise.de/index.html?message_id=1';
  await serveFixtureAt(context, url, 'heise.html');
  await serveFixtureAt(context, frameUrl, 'heise-message.html');
  const page = await context.newPage();
  await page.goto(url);

  await expect(page.locator('body')).toHaveAttribute('data-clicked', 'agree');
  await expect(page.locator('#sp_message_container_1')).toHaveCount(0);
  await expect
    .poll(async () => (await extension.tabState(url)).record?.entries)
    .toContainEqual(expect.objectContaining({ cmp: 'heise-sourcepoint', outcome: 'clicked', url: frameUrl }));
});
