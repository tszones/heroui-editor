import type { Browser, Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  choosePreview,
  DARK_ACCENT,
  DARK_BACKGROUND,
  LIGHT_ACCENT,
  LIGHT_RADIUS,
  revealDisclosure,
  tokenValue,
  waitResolved,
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
  await page.locator('h1', { hasText: 'Design System' }).waitFor();
  await waitToken(page, '--accent', LIGHT_ACCENT);
  await revealDisclosure(page, 'tokens');
  check(
    ctx,
    'fresh tab restores custom tokens from share link',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--radius')) === LIGHT_RADIUS &&
      (await page.getByLabel('Accent', { exact: true }).inputValue()) ===
        LIGHT_ACCENT
  );
  await choosePreview(page, 'Dark');
  await waitResolved(page, 'dark');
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
  await page.locator('h1', { hasText: 'Design System' }).waitFor();
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  await page.getByText('Link copied', { exact: true }).waitFor();
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  check(
    ctx,
    'share link contains URL-safe custom theme parameter',
    shareUrl.startsWith(`${base}/themes?`) &&
      /^[A-Za-z0-9_-]+$/.test(
        new URL(shareUrl).searchParams.get('custom') ?? ''
      ),
    shareUrl.slice(0, 90)
  );
  await verifySharedContext(browser, shareUrl, ctx);
}

export async function verifyReset(page: Page, ctx: Ctx) {
  await choosePreview(page, 'Light');
  await waitResolved(page, 'light');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForFunction(
    () => !document.documentElement.dataset.customTheme
  );
  await revealDisclosure(page, 'tokens');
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
    'reset clears localStorage and input values',
    (await page.evaluate(() =>
      localStorage.getItem('heroui-editor-custom-theme')
    )) === null &&
      (await page.getByLabel('Accent', { exact: true }).inputValue()) === ''
  );
  await shot(page, ctx, 'themes-reset-default');
}
