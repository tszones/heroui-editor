import type { Browser, Context } from './helpers.ts';
import { check, shot } from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';

const routes = [
  ['playground', '/playground', '.playground-page'],
  ['pricing', '/pricing', 'main h1'],
  ['blocks', '/blocks', 'main h1'],
  ['login', '/login', 'main h1'],
  ['zh-docs', '/zh-CN/docs/introduction', '.docs-prose'],
] as const;

export async function verifyRoutes(browser: Browser, ctx: Context) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const [name, path, selector] of routes) {
    await page.goto(`${BASE}${path}?scheme=light`, {
      waitUntil: 'networkidle',
    });
    const target = page.locator(selector).first();
    await target.waitFor({ timeout: 10000 });
    check(ctx, `route ${name} renders`, (await target.count()) > 0);
    await shot(page, ctx, `default-light-${name}-desktop`);
  }
  check(
    ctx,
    'site routes have no runtime errors',
    errors.length === 0,
    errors.join('; ')
  );
  await page.close();
}

export async function verifyThemeSwitcher(browser: Browser, ctx: Context) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/?scheme=light`, { waitUntil: 'networkidle' });
  const accent = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim()
    );
  const initial = await accent();
  await page.locator('.site-header-actions .theme-trigger').first().click();
  await page.locator('.theme-swatch-option:has(input[value="sky"])').click();
  await page.waitForFunction(
    () => document.documentElement.dataset.themePreset === 'sky'
  );
  const sky = await accent();
  const html = page.locator('html');
  check(
    ctx,
    'theme switcher selects sky',
    sky !== initial && sky.length > 0,
    sky
  );
  check(
    ctx,
    'theme switcher keeps official data-theme',
    (await html.getAttribute('data-theme')) === 'sky-light'
  );
  check(
    ctx,
    'theme switcher keeps light class',
    (await html.getAttribute('class'))?.includes('light') === true
  );
  await page
    .locator('.theme-swatch-option:has(input[value="default"])')
    .click();
  await page.waitForFunction(
    () => document.documentElement.dataset.themePreset === 'default'
  );
  check(
    ctx,
    'theme switcher returns to default',
    (await html.getAttribute('data-theme')) === 'light'
  );
  await page.close();
}
