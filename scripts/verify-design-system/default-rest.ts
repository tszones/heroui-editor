import type { Browser, Context } from './helpers.ts';
import { check, expectColorToken, expectValue, shot } from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';
const FRAME = '[data-editor-frame]';

export async function verifyDefaultDocs(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/docs/introduction?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: fixture });
  await page.locator('.docs-page-actions .button').first().waitFor();
  await page
    .getByRole('button', { name: 'Search documentation' })
    .first()
    .click();
  await page.locator('.docs-search-dialog').waitFor();
  await expectValue(
    ctx,
    page,
    'default search field radius',
    '.search-field__group',
    'border-radius',
    '8px'
  );
  await expectValue(
    ctx,
    page,
    'default field border width',
    '.search-field__group',
    'border-top-width',
    '3px',
    0.1
  );
  await expectValue(
    ctx,
    page,
    'default search dialog radius',
    '.docs-search-dialog',
    'border-radius',
    '12px'
  );
  await shot(page, ctx, 'default-export-light-docs-search-desktop');
  await page.keyboard.press('Escape');
  await page.locator('.docs-search-dialog').waitFor({ state: 'hidden' });
  await expectValue(
    ctx,
    page,
    'default docs example radius',
    '.docs-example',
    'border-radius',
    '10px'
  );
  await shot(page, ctx, 'default-export-light-docs-desktop');
  await page.close();
}

export async function verifyDefaultDark(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?scheme=dark`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: fixture });
  await page.locator(FRAME).waitFor();
  const html = page.locator('html');
  check(
    ctx,
    'default dark class',
    (await html.getAttribute('class'))?.includes('dark') === true
  );
  check(
    ctx,
    'default dark data-theme',
    (await html.getAttribute('data-theme')) === 'dark'
  );
  await expectColorToken(
    ctx,
    page,
    'default dark background',
    'body',
    'background-color',
    '--background'
  );
  await expectValue(
    ctx,
    page,
    'default dark editor radius',
    FRAME,
    'border-radius',
    '12px'
  );
  await shot(page, ctx, 'default-export-dark-playground-desktop');
  await page.close();
}

export async function verifyLegacyStorage(browser: Browser, ctx: Context) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('heroui-editor-theme', 'glass-light');
  });
  await page.reload({ waitUntil: 'networkidle' });
  const html = page.locator('html');
  check(
    ctx,
    'legacy storage data-theme',
    (await html.getAttribute('data-theme')) === 'glass-light'
  );
  check(
    ctx,
    'legacy storage light class',
    (await html.getAttribute('class'))?.includes('light') === true
  );
  const migrated = await page.evaluate(() =>
    localStorage.getItem('heroui-editor-theme')
  );
  check(
    ctx,
    'legacy storage migrates to JSON selection',
    migrated === JSON.stringify({ preset: 'glass', mode: 'light' }),
    migrated
  );
  await page.close();
}
