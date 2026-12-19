import type { Page } from 'playwright';
import { check, close, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  computed,
  fillToken,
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
  px,
  resolvedColor,
  revealDisclosure,
  tokenValue,
  waitToken,
} from './support.ts';

export async function verifyInitialPage(page: Page, ctx: Ctx) {
  await page.goto(`${base}/themes?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator('h1', { hasText: 'Design System' }).waitFor();
  check(
    ctx,
    'themes page renders in English',
    (await page.title()).includes('Design System')
  );
  check(
    ctx,
    'themes page starts from examples and collapsed tokens',
    (await page
      .getByRole('button', { name: 'Randomize', exact: true })
      .count()) === 1 &&
      (await page
        .getByRole('tab', { name: 'Components', exact: true })
        .count()) === 1 &&
      (await page
        .locator('[data-themes-disclosure="tokens"]')
        .getAttribute('aria-expanded')) === 'false'
  );
  await revealDisclosure(page, 'tokens');
  check(
    ctx,
    'themes page exposes token groups and inputs',
    (await page.locator('.themes-group').count()) === 6 &&
      (await page.locator('.themes-input').count()) >= 40,
    String(await page.locator('.themes-input').count())
  );
  await noOverflow(page, 'themes desktop light', ctx);
  await shot(page, ctx, 'themes-light-desktop');
}

export async function fillLightTokens(page: Page) {
  await fillToken(page, 'Accent', LIGHT_ACCENT);
  await fillToken(page, 'Background', LIGHT_BACKGROUND);
  await fillToken(page, 'Secondary surface', LIGHT_SURFACE_SECONDARY);
  await fillToken(page, 'Radius', LIGHT_RADIUS);
  await fillToken(page, 'Field radius', LIGHT_FIELD_RADIUS);
  await fillToken(page, 'Spacing', LIGHT_SPACING);
  await fillToken(page, 'Sans font', LIGHT_SANS);
  await fillToken(page, 'Heading font', LIGHT_HEADING);
  await fillToken(page, 'Surface shadow', LIGHT_SURFACE_SHADOW);
  await fillToken(page, 'Glass blur', LIGHT_GLASS_BLUR);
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
  const accentSwatch = await computed(
    page,
    '.themes-field:has([data-token="--accent"]) .themes-token-swatch',
    'background-color'
  );
  check(
    ctx,
    'accent swatch resolves edited token',
    accentSwatch === (await resolvedColor(page, '--accent')),
    accentSwatch
  );
  check(
    ctx,
    'body font uses edited sans font',
    (await computed(page, 'body', 'font-family')).includes('Georgia')
  );
  check(
    ctx,
    'heading font uses edited heading font',
    (await computed(page, 'h1', 'font-family')).includes('Times New Roman')
  );
  const groupRadius = px(
    await computed(page, '.themes-group', 'border-radius')
  );
  check(
    ctx,
    'radius token scales component radius',
    close(String(groupRadius), '40', 1.5),
    String(groupRadius)
  );
  const groupPadding = px(await computed(page, '.themes-group', 'padding-top'));
  check(
    ctx,
    'spacing token scales component padding',
    close(String(groupPadding), '24', 1.5),
    String(groupPadding)
  );
  const inputRadius = px(
    await computed(page, '.themes-input', 'border-radius')
  );
  check(
    ctx,
    'field-radius token scales input radius',
    close(String(inputRadius), '19.2', 1.5),
    String(inputRadius)
  );
  const shadow = await computed(page, '.themes-group', 'box-shadow');
  check(
    ctx,
    'surface shadow token reaches themed surfaces',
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
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved', { exact: true }).waitFor();
  check(ctx, 'save action reports saved state', true);
  await shot(page, ctx, 'themes-edited-desktop');
}

export async function verifyPersistence(page: Page, ctx: Ctx) {
  await revealDisclosure(page, 'css');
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
  await page.locator('h1', { hasText: 'Design System' }).waitFor();
  await waitToken(page, '--accent', LIGHT_ACCENT);
  await revealDisclosure(page, 'tokens');
  await revealDisclosure(page, 'css');
  check(ctx, 'reload restores custom tokens', true);
  check(
    ctx,
    'reload restores token input values',
    (await page.getByLabel('Accent', { exact: true }).inputValue()) ===
      LIGHT_ACCENT
  );
  check(
    ctx,
    'reload restores custom CSS',
    (
      await page.getByLabel('Custom CSS', { exact: true }).inputValue()
    ).includes('playground-toolbar')
  );
}
