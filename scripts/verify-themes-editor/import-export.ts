import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import { check, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  choosePreview,
  computed,
  newTrackedContext,
  resolvedColor,
  revealDisclosure,
  tokenValue,
  waitResolved,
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
  await revealDisclosure(page, 'css');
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
  await choosePreview(page, 'Dark');
  await waitResolved(page, 'dark');
  await waitToken(page, '--background', 'oklch(0.18 0.015 55)');
  check(
    ctx,
    'default fixture dark values apply and inherit :root tokens',
    (await tokenValue(page, '--accent')) === 'oklch(0.75 0.16 45)' &&
      (await tokenValue(page, '--spacing')) === '0.3125rem' &&
      (await tokenValue(page, '--font-sans')).includes('Export Body')
  );
  await choosePreview(page, 'Light');
  await waitResolved(page, 'light');
}

async function verifyExportRoundTrip(page: Page, ctx: Ctx) {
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
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForFunction(
    () => !document.documentElement.dataset.customTheme
  );
  await page.getByLabel('Import HeroUI CSS', { exact: true }).fill(exported);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await waitToken(page, '--accent', 'oklch(0.55 0.19 32)');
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
  await page.locator('input[type=file]').setInputFiles({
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
  await choosePreview(page, 'Dark');
  await waitResolved(page, 'dark');
  await waitToken(page, '--glass-blur', '36px');
  check(
    ctx,
    'Pro glass dark tokens apply independently',
    (await tokenValue(page, '--accent')) === 'oklch(0.82 0.1 255)' &&
      (await tokenValue(page, '--radius')) === '1rem'
  );
  await shot(page, ctx, 'themes-import-glass');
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
  await page
    .getByLabel('Import HeroUI CSS', { exact: true })
    .fill('a { color: red');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByRole('alert').waitFor();
  check(
    ctx,
    'invalid CSS import reports a readable error and keeps state',
    (await page.getByRole('alert').innerText()) ===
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
    await page.locator('h1', { hasText: 'Design System' }).waitFor();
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
