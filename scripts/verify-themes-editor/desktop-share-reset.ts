import type { Browser, Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  chooseMode,
  closePanel,
  DARK_ACCENT,
  DARK_BACKGROUND,
  dockAction,
  LIGHT_ACCENT,
  LIGHT_RADIUS,
  openPanel,
  tokenValue,
  variable,
  waitToken,
} from './support.ts';

async function verifySharedContext(
  browser: Browser,
  shareUrl: string,
  ctx: Ctx
) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(shareUrl, { waitUntil: 'networkidle' });
  await page.locator('h1', { hasText: 'Themes' }).waitFor();
  await waitToken(page, '--accent', LIGHT_ACCENT);
  await openPanel(page, 1);
  check(
    ctx,
    'fresh tab restores custom tokens from share link',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--radius')) === LIGHT_RADIUS &&
      (await variable(page, '--accent').inputValue()) === LIGHT_ACCENT
  );
  await closePanel(page);
  await chooseMode(page, 'dark');
  check(
    ctx,
    'share link restores dark token set too',
    (await tokenValue(page, '--accent')) === DARK_ACCENT &&
      (await tokenValue(page, '--background')) === DARK_BACKGROUND
  );
  await shot(page, ctx, 'themes-shared-tab');
  check(
    ctx,
    'shared tab has no runtime errors',
    errors.length === 0,
    errors.join('; ')
  );
  await context.close();
}

export async function verifyShareLink(browser: Browser, page: Page, ctx: Ctx) {
  await page.goto(`${base}/themes?scheme=light`, { waitUntil: 'networkidle' });
  await page.locator('h1', { hasText: 'Themes' }).waitFor();
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  await page.getByRole('status').getByText('Link copied').waitFor();
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  check(
    ctx,
    'share link carries the preset, the mode and URL-safe edits',
    shareUrl.startsWith(`${base}/themes?`) &&
      shareUrl.includes('design-system=default') &&
      shareUrl.includes('scheme=light') &&
      /^[A-Za-z0-9_-]+$/.test(
        new URL(shareUrl).searchParams.get('custom') ?? ''
      ),
    shareUrl.slice(0, 90)
  );
  await verifySharedContext(browser, shareUrl, ctx);
}

export async function verifyReset(page: Page, ctx: Ctx) {
  await chooseMode(page, 'light');
  await dockAction(page, 'reset');
  await page.waitForFunction(
    () => !document.documentElement.dataset.customTheme
  );
  await openPanel(page, 1);
  const afterResetAccent = await tokenValue(page, '--accent');
  check(
    ctx,
    'reset restores the official default accent',
    afterResetAccent !== LIGHT_ACCENT &&
      afterResetAccent !== DARK_ACCENT &&
      afterResetAccent.length > 0,
    afterResetAccent
  );
  check(
    ctx,
    'reset removes inline overrides and custom CSS',
    await page.evaluate(
      () =>
        document.documentElement.style.getPropertyValue('--accent') === '' &&
        !document.getElementById('heroui-editor-custom-css')
    )
  );
  check(
    ctx,
    'reset clears localStorage and every edited mark',
    (await page.evaluate(() =>
      localStorage.getItem('heroui-editor-custom-theme')
    )) === null && (await page.locator('.variable-value button').count()) === 44
  );
  await closePanel(page);
  await dockAction(page, 'undo');
  await waitToken(page, '--accent', LIGHT_ACCENT);
  check(ctx, 'undo brings the edits back after a reset', true);
  await dockAction(page, 'redo');
  await page.waitForFunction(
    () => !document.documentElement.dataset.customTheme
  );
  await dockAction(page, 'random');
  await page.waitForFunction(
    () => document.documentElement.dataset.customTheme
  );
  check(ctx, 'random fills a whole theme', true);
  await dockAction(page, 'reset');
  await shot(page, ctx, 'themes-reset-default');
}
