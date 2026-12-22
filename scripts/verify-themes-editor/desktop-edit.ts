import type { Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  closePanel,
  computed,
  fillTokens,
  LIGHT_ACCENT,
  LIGHT_BACKGROUND,
  LIGHT_FIELD_RADIUS,
  LIGHT_GLASS_BLUR,
  LIGHT_HEADING,
  LIGHT_RADIUS,
  LIGHT_SANS,
  LIGHT_SPACING,
  LIGHT_SURFACE_SECONDARY,
  LIGHT_SURFACE_SHADOW,
  noOverflow,
  openPanel,
  resolvedColor,
  tokenValue,
  variable,
  waitToken,
} from './support.ts';

export async function verifyInitialPage(page: Page, ctx: Ctx) {
  await page.goto(`${base}/themes?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator('h1', { hasText: 'Themes' }).waitFor();
  check(
    ctx,
    'the page opens on the document with every theme in reach',
    (await page.title()).includes('Design System') &&
      (await page.locator('.sheet[data-editor-frame]').count()) === 1 &&
      (await page.locator('.ribbon-strip').count()) === 14 &&
      (await page.locator('.mode-switch').count()) === 1
  );
  await openPanel(page, 1);
  const fields = await page.locator('.variable textarea').count();
  check(ctx, 'the panel lists 44 variables', fields === 44, fields);
  const cut = await page
    .locator('.variable textarea')
    .evaluateAll(
      (areas) =>
        areas.filter(
          (area) =>
            area.scrollWidth > area.clientWidth + 1 ||
            area.scrollHeight > area.clientHeight + 1
        ).length
    );
  check(ctx, 'every value is shown in full', cut === 0, cut);
  await closePanel(page);
  await noOverflow(page, 'themes desktop light', ctx);
  await shot(page, ctx, 'themes-light-desktop');
}

export async function fillLightTokens(page: Page) {
  await fillTokens(page, [
    ['--accent', LIGHT_ACCENT],
    ['--background', LIGHT_BACKGROUND],
    ['--surface-secondary', LIGHT_SURFACE_SECONDARY],
    ['--radius', LIGHT_RADIUS],
    ['--field-radius', LIGHT_FIELD_RADIUS],
    ['--spacing', LIGHT_SPACING],
    ['--font-sans', LIGHT_SANS],
    ['--font-heading', LIGHT_HEADING],
    ['--surface-shadow', LIGHT_SURFACE_SHADOW],
    ['--glass-blur', LIGHT_GLASS_BLUR],
  ]);
}

export async function verifyLightTokenValues(page: Page, ctx: Ctx) {
  await waitToken(page, '--accent', LIGHT_ACCENT);
  const expected: Array<[string, string]> = [
    ['--accent', LIGHT_ACCENT],
    ['--background', LIGHT_BACKGROUND],
    ['--surface-secondary', LIGHT_SURFACE_SECONDARY],
    ['--radius', LIGHT_RADIUS],
    ['--field-radius', LIGHT_FIELD_RADIUS],
    ['--spacing', LIGHT_SPACING],
    ['--font-sans', LIGHT_SANS],
    ['--font-heading', LIGHT_HEADING],
    ['--glass-blur', LIGHT_GLASS_BLUR],
  ];
  for (const [token, value] of expected) {
    check(
      ctx,
      `${token.slice(2)} token applies live`,
      (await tokenValue(page, token)) === value,
      await tokenValue(page, token)
    );
  }
}

export async function verifyThemedPageStyles(page: Page, ctx: Ctx) {
  const bodyBg = await computed(page, 'body', 'background-color');
  check(
    ctx,
    'body background follows edited token',
    bodyBg === (await resolvedColor(page, '--background')),
    bodyBg
  );
  check(
    ctx,
    'the swatch in the dock follows the edited accent',
    (await computed(page, '.accent-swatch span', 'background-color')) ===
      (await resolvedColor(page, '--accent'))
  );
  check(
    ctx,
    'the document uses the edited font',
    (await computed(page, '.sheet h1', 'font-family')).includes('Georgia')
  );
  const shadow = await computed(page, '.dock', 'box-shadow');
  check(
    ctx,
    'the edited surface shadow reaches the dock',
    shadow.includes('6px') && shadow.includes('0.25'),
    shadow
  );
  const savedRaw = await page.evaluate(() =>
    localStorage.getItem('heroui-editor-custom-theme')
  );
  check(
    ctx,
    'editing persists custom tokens to localStorage',
    Boolean(savedRaw?.includes(LIGHT_ACCENT)),
    savedRaw ? 'stored' : 'missing'
  );
  await openPanel(page, 0);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved', { exact: true }).waitFor();
  await closePanel(page);
  check(ctx, 'save action reports saved state', true);
  await shot(page, ctx, 'themes-edited-desktop');
}

export async function verifyPersistence(page: Page, ctx: Ctx) {
  await openPanel(page, 0);
  await page
    .getByLabel('Custom CSS', { exact: true })
    .fill('.playground-toolbar { border: 3px solid var(--accent); }');
  await page.waitForFunction(() =>
    Boolean(
      document
        .getElementById('heroui-editor-custom-css')
        ?.textContent?.includes('playground-toolbar')
    )
  );
  await page.reload({ waitUntil: 'networkidle' });
  await waitToken(page, '--accent', LIGHT_ACCENT);
  await openPanel(page, 0);
  check(
    ctx,
    'reload restores custom CSS',
    (
      await page.getByLabel('Custom CSS', { exact: true }).inputValue()
    ).includes('playground-toolbar')
  );
  await openPanel(page, 1);
  check(
    ctx,
    'reload restores variables',
    (await variable(page, '--accent').inputValue()) === LIGHT_ACCENT
  );
  await closePanel(page);
}
