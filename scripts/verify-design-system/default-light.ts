import { verifyDefaultExport } from './default-export.ts';
import type { Browser, Context } from './helpers.ts';
import {
  check,
  css,
  expectTokenContains,
  expectValue,
  shot,
} from './helpers.ts';

const BASE = 'http://127.0.0.1:5274';
const FRAME = '[data-editor-frame]';

export async function verifyDefaultLight(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(`${BASE}/playground?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator(FRAME).waitFor();
  const html = page.locator('html');
  check(
    ctx,
    'default light classes',
    (await html.getAttribute('class'))?.includes('light') === true
  );
  check(
    ctx,
    'default light data-theme',
    (await html.getAttribute('data-theme')) === 'light'
  );
  await expectTokenContains(
    ctx,
    page,
    'default Inter fallback',
    '--font-sans',
    'Inter Variable'
  );
  await expectValue(
    ctx,
    page,
    'default frame radius',
    FRAME,
    'border-radius',
    '12px'
  );
  await shot(page, ctx, 'default-light-playground-desktop');
  await page.addStyleTag({ content: fixture });
  await page.waitForTimeout(100);
  await verifyDefaultExport(ctx, page);
  await page.addStyleTag({
    content: '@layer components { .button { letter-spacing: 0.13em; } }',
  });
  await page.waitForTimeout(50);
  const spacing = Number.parseFloat(
    await css(page, '.button', 'letter-spacing')
  );
  check(
    ctx,
    'official button component override',
    spacing > 0.5,
    await css(page, '.button', 'letter-spacing')
  );
  await shot(page, ctx, 'default-export-light-playground-desktop');
  await page.close();
}
