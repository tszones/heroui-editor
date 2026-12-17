import type { Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  type Ctx,
  choosePreview,
  computed,
  DARK_ACCENT,
  DARK_BACKGROUND,
  fillToken,
  LIGHT_ACCENT,
  LIGHT_BACKGROUND,
  resolvedColor,
  tokenValue,
  waitResolved,
  waitToken,
} from './support.ts';

export async function verifyDarkMode(page: Page, ctx: Ctx) {
  await choosePreview(page, 'Dark');
  await waitResolved(page, 'dark');
  await page.waitForFunction(
    () => document.documentElement.dataset.themeMode === 'dark'
  );
  check(
    ctx,
    'switching to dark clears light overrides from active preview',
    (await tokenValue(page, '--accent')) !== LIGHT_ACCENT,
    await tokenValue(page, '--accent')
  );
  check(
    ctx,
    'dark editing set auto-follows resolved mode',
    (await page.getByLabel('Accent', { exact: true }).inputValue()) === ''
  );
  await fillToken(page, 'Accent', DARK_ACCENT);
  await fillToken(page, 'Background', DARK_BACKGROUND);
  await waitToken(page, '--accent', DARK_ACCENT);
  check(
    ctx,
    'dark accent applies in dark preview',
    (await tokenValue(page, '--accent')) === DARK_ACCENT
  );
  check(
    ctx,
    'dark background applies in dark preview',
    (await tokenValue(page, '--background')) === DARK_BACKGROUND
  );
  const darkBodyBg = await computed(page, 'body', 'background-color');
  check(
    ctx,
    'dark body background follows dark token',
    darkBodyBg === (await resolvedColor(page, '--background')),
    darkBodyBg
  );
  await shot(page, ctx, 'themes-dark-edited');
}

export async function verifyModeSeparation(page: Page, ctx: Ctx) {
  await page
    .getByRole('group', { name: 'Edit tokens' })
    .getByRole('button', { name: 'Light', exact: true })
    .click();
  check(
    ctx,
    'light token set still has its own accent',
    (await page.getByLabel('Accent', { exact: true }).inputValue()) ===
      LIGHT_ACCENT
  );
  check(
    ctx,
    'light override is not active while dark is previewed',
    (await tokenValue(page, '--accent')) === DARK_ACCENT
  );
  await choosePreview(page, 'Light');
  await waitResolved(page, 'light');
  await waitToken(page, '--accent', LIGHT_ACCENT);
  check(
    ctx,
    'switching back to light restores light values',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--background')) === LIGHT_BACKGROUND
  );
}

export async function verifySystemMode(page: Page, ctx: Ctx) {
  await page.emulateMedia({ colorScheme: 'dark' });
  await choosePreview(page, 'System');
  await waitResolved(page, 'dark');
  check(
    ctx,
    'system mode resolves dark and applies dark tokens',
    (await tokenValue(page, '--accent')) === DARK_ACCENT &&
      (await tokenValue(page, '--background')) === DARK_BACKGROUND
  );
  await page.emulateMedia({ colorScheme: 'light' });
  await waitResolved(page, 'light');
  check(
    ctx,
    'system mode resolves light and applies light tokens',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT
  );
  await page.emulateMedia({ colorScheme: null });
}
