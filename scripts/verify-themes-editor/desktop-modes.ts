import type { Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  chooseMode,
  computed,
  DARK_ACCENT,
  DARK_BACKGROUND,
  fillTokens,
  LIGHT_ACCENT,
  LIGHT_BACKGROUND,
  openPanel,
  resolvedColor,
  tokenValue,
  variable,
  waitResolved,
  waitToken,
} from './support.ts';

export async function verifyDarkMode(page: Page, ctx: Ctx) {
  await chooseMode(page, 'dark');
  await page.waitForFunction(
    () => document.documentElement.dataset.themeMode === 'dark'
  );
  check(
    ctx,
    'switching to dark clears light overrides from active preview',
    (await tokenValue(page, '--accent')) !== LIGHT_ACCENT,
    await tokenValue(page, '--accent')
  );
  await openPanel(page, 1);
  check(
    ctx,
    'the panel lists the values of the mode on screen',
    (await variable(page, '--accent').inputValue()) !== LIGHT_ACCENT
  );
  await fillTokens(page, [
    ['--accent', DARK_ACCENT],
    ['--background', DARK_BACKGROUND],
  ]);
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
  await chooseMode(page, 'light');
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
  // The page switch is light or dark; following the system is in the header.
  await page.evaluate(() =>
    localStorage.setItem(
      'heroui-editor-theme',
      JSON.stringify({ preset: 'default', mode: 'system' })
    )
  );
  await page.goto(`${base}/themes`, { waitUntil: 'networkidle' });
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
