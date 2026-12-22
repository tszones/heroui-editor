import type { Browser, Context } from './helpers.ts';
import {
  check,
  expectColorToken,
  expectContains,
  expectValue,
  shot,
  token,
  toPx,
} from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';
const FRAME = '[data-editor-frame]';

export async function verifyGlassDocs(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(
    `${BASE}/docs/introduction?design-system=glass&scheme=light`,
    { waitUntil: 'networkidle' }
  );
  await page.addStyleTag({ content: fixture });
  await page
    .getByRole('button', { name: 'Search documentation' })
    .first()
    .click();
  await page.locator('.docs-search-dialog').waitFor();
  await expectValue(
    ctx,
    page,
    'glass search field radius',
    '.search-field__group',
    'border-radius',
    '32px'
  );
  await expectValue(
    ctx,
    page,
    'glass search dialog radius',
    '.docs-search-dialog',
    'border-radius',
    '48px'
  );
  await expectContains(
    ctx,
    page,
    'glass dialog blur',
    '.modal__dialog',
    'backdrop-filter',
    'blur(20px)'
  );
  await expectColorToken(
    ctx,
    page,
    'glass dialog overlay',
    '.docs-search-dialog',
    'background-color',
    '--overlay'
  );
  await shot(page, ctx, 'glass-light-docs-search-desktop');
  await page.keyboard.press('Escape');
  await page.locator('.docs-search-dialog').waitFor({ state: 'hidden' });
  await expectValue(
    ctx,
    page,
    'glass docs example radius',
    '.docs-example',
    'border-radius',
    '40px'
  );
  await shot(page, ctx, 'glass-light-docs-desktop');
  await page.close();
}

export async function verifyGlassDark(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?design-system=glass&scheme=dark`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: fixture });
  await page.locator(FRAME).waitFor();
  const html = page.locator('html');
  check(
    ctx,
    'glass dark class',
    (await html.getAttribute('class'))?.includes('dark') === true
  );
  check(
    ctx,
    'glass dark data-theme',
    (await html.getAttribute('data-theme')) === 'glass-dark'
  );
  check(
    ctx,
    'glass dark blur token',
    Math.abs(toPx(await token(page, '--glass-blur')) - 36) < 0.1,
    await token(page, '--glass-blur')
  );
  await expectColorToken(
    ctx,
    page,
    'glass dark background',
    'body',
    'background-color',
    '--background'
  );
  await shot(page, ctx, 'glass-dark-playground-desktop');
  await page.close();
}
