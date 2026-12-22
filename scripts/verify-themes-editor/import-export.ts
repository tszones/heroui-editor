import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  chooseMode,
  closePanel,
  computed,
  dockAction,
  newTrackedContext,
  openPanel,
  resolvedColor,
  tokenValue,
  waitToken,
} from './support.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fixtureDefault = readFileSync(
  join(root, 'tests/fixtures/default-export.css'),
  'utf8'
);
const fixtureGlass = readFileSync(
  join(root, 'tests/fixtures/pro-glass-export.css'),
  'utf8'
);

async function verifyDefaultImport(page: Page, ctx: Ctx) {
  await openPanel(page, 2);
  await page
    .getByLabel('Import HeroUI CSS', { exact: true })
    .fill(fixtureDefault);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await waitToken(page, '--accent', 'oklch(0.55 0.19 32)');
  check(
    ctx,
    'default fixture import applies tokens',
    (await tokenValue(page, '--accent')) === 'oklch(0.55 0.19 32)' &&
      (await tokenValue(page, '--radius')) === '0.25rem' &&
      (await tokenValue(page, '--field-radius')) === '0.5rem' &&
      (await tokenValue(page, '--spacing')) === '0.3125rem' &&
      (await tokenValue(page, '--glass-blur')) === '11px' &&
      (await tokenValue(page, '--font-heading')).includes('Export Heading'),
    await tokenValue(page, '--accent')
  );
  await openPanel(page, 0);
  const customCss = await page
    .getByLabel('Custom CSS', { exact: true })
    .inputValue();
  check(
    ctx,
    'default fixture import keeps @layer component overrides',
    customCss.includes('@layer components') && customCss.includes('@font-face')
  );
  check(
    ctx,
    'imported default fixture renders through body background',
    (await computed(page, 'body', 'background-color')) ===
      (await resolvedColor(page, '--background'))
  );
  await shot(page, ctx, 'themes-import-default');
}

async function verifyDefaultDark(page: Page, ctx: Ctx) {
  await closePanel(page);
  await chooseMode(page, 'dark');
  await waitToken(page, '--background', 'oklch(0.18 0.015 55)');
  check(
    ctx,
    'default fixture dark values apply and inherit :root tokens',
    (await tokenValue(page, '--accent')) === 'oklch(0.75 0.16 45)' &&
      (await tokenValue(page, '--spacing')) === '0.3125rem' &&
      (await tokenValue(page, '--font-sans')).includes('Export Body')
  );
  await chooseMode(page, 'light');
}

async function verifyExportRoundTrip(page: Page, ctx: Ctx) {
  await openPanel(page, 0);
  const exported = await page
    .getByLabel('Export Web CSS', { exact: true })
    .inputValue();
  check(
    ctx,
    'export produces official HeroUI selectors and tokens',
    exported.includes(':root,\n.light,\n.default,') &&
      exported.includes('[data-theme="light"]') &&
      exported.includes('.dark,\n[data-theme="dark"]') &&
      exported.includes('--accent: oklch(0.55 0.19 32);') &&
      exported.includes('@layer components') &&
      !exported.includes('data-theme-preset'),
    exported.slice(0, 120)
  );
  await closePanel(page);
  await dockAction(page, 'reset');
  await page.waitForFunction(
    () => !document.documentElement.dataset.customTheme
  );
  await openPanel(page, 2);
  await page.getByLabel('Import HeroUI CSS', { exact: true }).fill(exported);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await waitToken(page, '--accent', 'oklch(0.55 0.19 32)');
  await openPanel(page, 0);
  check(
    ctx,
    'exported CSS can be re-imported without loss',
    (await tokenValue(page, '--accent')) === 'oklch(0.55 0.19 32)' &&
      (await tokenValue(page, '--field-radius')) === '0.5rem' &&
      (
        await page.getByLabel('Custom CSS', { exact: true }).inputValue()
      ).includes('@layer components')
  );
}

async function verifyGlassUpload(page: Page, ctx: Ctx) {
  await openPanel(page, 2);
  await page.locator('.theme-panel input[type=file]').setInputFiles({
    name: 'glass-with-import.css',
    mimeType: 'text/css',
    buffer: Buffer.from(
      `@import "@heroui-pro/react/themes/glass";\n${fixtureGlass}`
    ),
  });
  await waitToken(page, '--radius', '1rem');
  check(
    ctx,
    'Pro glass fixture upload applies tokens and maps Pro import',
    (await tokenValue(page, '--field-radius')) === '2rem' &&
      (await tokenValue(page, '--glass-blur')) === '20px' &&
      (await page.evaluate(
        () => document.documentElement.dataset.themePreset
      )) === 'glass',
    await tokenValue(page, '--glass-blur')
  );
  await closePanel(page);
  await chooseMode(page, 'dark');
  await waitToken(page, '--glass-blur', '36px');
  check(
    ctx,
    'Pro glass dark tokens apply independently',
    (await tokenValue(page, '--accent')) === 'oklch(0.82 0.1 255)' &&
      (await tokenValue(page, '--radius')) === '1rem'
  );
  await shot(page, ctx, 'themes-import-glass');
  await openPanel(page, 0);
  const glassExport = await page
    .getByLabel('Export Web CSS', { exact: true })
    .inputValue();
  check(
    ctx,
    'Pro glass export keeps dark and light tokens',
    glassExport.includes('--glass-blur: 20px;') &&
      glassExport.includes('--glass-blur: 36px;') &&
      glassExport.includes('--radius: 1rem;')
  );
}

async function verifyInvalidImport(page: Page, ctx: Ctx) {
  await openPanel(page, 2);
  await page
    .getByLabel('Import HeroUI CSS', { exact: true })
    .fill('a { color: red');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.locator('.theme-panel [role=alert]').waitFor();
  check(
    ctx,
    'invalid CSS import reports a readable error and keeps state',
    (await page.locator('.theme-panel [role=alert]').innerText()) ===
      'Could not parse this CSS.' &&
      (await tokenValue(page, '--glass-blur')) === '36px'
  );
}

export async function verifyImportExportSuite(browser: Browser, ctx: Ctx) {
  const { context, page, errors } = await newTrackedContext(browser);
  try {
    await page.goto(`${base}/themes?scheme=light`, {
      waitUntil: 'networkidle',
    });
    await page.locator('h1', { hasText: 'Themes' }).waitFor();
    await verifyDefaultImport(page, ctx);
    await verifyDefaultDark(page, ctx);
    await verifyExportRoundTrip(page, ctx);
    await verifyGlassUpload(page, ctx);
    await verifyInvalidImport(page, ctx);
    check(
      ctx,
      'import/export flow has no runtime errors',
      errors.length === 0,
      errors.join('; ')
    );
  } finally {
    await context.close();
  }
}
