import { verifyGlassExport, verifyGlassMenu } from './glass-export.ts';
import type { Browser, Context } from './helpers.ts';
import {
  check,
  expectColorToken,
  expectContains,
  expectTokenContains,
  expectValue,
  shot,
  token,
  toPx,
} from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';
const FRAME = '[data-editor-frame]';

export async function verifyGlassLight(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?design-system=glass&scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator(FRAME).waitFor();
  const html = page.locator('html');
  check(
    ctx,
    'glass light data-theme',
    (await html.getAttribute('data-theme')) === 'glass-light'
  );
  check(
    ctx,
    'glass light class',
    (await html.getAttribute('class'))?.includes('light') === true
  );
  check(
    ctx,
    'glass blur token',
    Math.abs(toPx(await token(page, '--glass-blur')) - 20) < 0.1,
    await token(page, '--glass-blur')
  );
  await expectTokenContains(
    ctx,
    page,
    'glass accent token',
    '--accent',
    'oklch'
  );
  await verifyGlassExport(ctx, page, fixture);
  const trigger = page.locator('.site-header-actions .theme-trigger').first();
  await trigger.click();
  const popover = page.locator('.theme-popover');
  await popover.waitFor();
  await expectValue(
    ctx,
    page,
    'glass theme popover radius',
    '.theme-popover',
    'border-radius',
    '48px'
  );
  await expectColorToken(
    ctx,
    page,
    'glass theme popover overlay',
    '.theme-popover',
    'background-color',
    '--overlay'
  );
  await shot(page, ctx, 'glass-light-theme-popover-desktop', false);
  await page.keyboard.press('Escape');
  await popover.waitFor({ state: 'hidden' });
  await verifyGlassMenu(ctx, page, fixture);
  await page.close();
}
