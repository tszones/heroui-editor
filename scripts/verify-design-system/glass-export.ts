import type { Page } from 'playwright';
import type { Context } from './helpers.ts';
import {
  expectColorToken,
  expectContains,
  expectTokenLength,
  expectValue,
  shot,
} from './helpers.ts';

const FRAME = '[data-editor-frame]';
const MENU = '[data-editor-slash-menu]';

export async function verifyGlassExport(
  ctx: Context,
  page: Page,
  fixture: string
) {
  await page.addStyleTag({ content: fixture });
  await page.waitForTimeout(100);
  await expectTokenLength(ctx, page, 'glass export radius', '--radius', 16);
  await expectTokenLength(
    ctx,
    page,
    'glass export field-radius',
    '--field-radius',
    32
  );
  await expectTokenLength(ctx, page, 'glass export spacing', '--spacing', 3.75);
  await expectValue(
    ctx,
    page,
    'glass container spacing',
    '.site-container',
    'padding-left',
    '37.5px',
    0.2
  );
  await expectContains(
    ctx,
    page,
    'glass body font',
    'body',
    'font-family',
    'Glass Export'
  );
  await expectContains(
    ctx,
    page,
    'glass heading font',
    'main h1',
    'font-family',
    'Glass Export Display'
  );
  await expectValue(
    ctx,
    page,
    'glass editor radius',
    FRAME,
    'border-radius',
    '24px'
  );
  await expectValue(
    ctx,
    page,
    'glass button radius',
    'main .button',
    'border-radius',
    '48px'
  );
  await expectColorToken(
    ctx,
    page,
    'glass background token',
    'body',
    'background-color',
    '--background'
  );
}

export async function verifyGlassMenu(
  ctx: Context,
  page: Page,
  fixture: string
) {
  await page.addStyleTag({ content: fixture });
  const editor = page.locator(`${FRAME} [contenteditable="true"]`);
  await editor.locator('p').last().click();
  await page.waitForTimeout(100);
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  await page.keyboard.type('/');
  await page.locator(MENU).waitFor({ timeout: 5000 });
  await expectContains(
    ctx,
    page,
    'glass slash menu blur',
    MENU,
    'backdrop-filter',
    'blur(20px)'
  );
  await expectValue(
    ctx,
    page,
    'glass slash menu radius',
    MENU,
    'border-radius',
    '24px'
  );
  await expectColorToken(
    ctx,
    page,
    'glass slash menu overlay',
    MENU,
    'background-color',
    '--overlay'
  );
  await shot(page, ctx, 'glass-light-playground-slash-menu-desktop', false);
  await page.keyboard.press('Escape');
  await page.locator(MENU).waitFor({ state: 'hidden' });
  await editor.locator('p').first().click();
  await page.waitForTimeout(100);
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page
    .locator('[data-editor-floating-toolbar]')
    .waitFor({ timeout: 5000 });
  await expectContains(
    ctx,
    page,
    'glass floating toolbar blur',
    '[data-editor-floating-toolbar]',
    'backdrop-filter',
    'blur(20px)'
  );
  await expectValue(
    ctx,
    page,
    'glass floating toolbar radius',
    '[data-editor-floating-toolbar]',
    'border-radius',
    '24px'
  );
  await expectColorToken(
    ctx,
    page,
    'glass floating toolbar overlay',
    '[data-editor-floating-toolbar]',
    'background-color',
    '--overlay'
  );
  await shot(
    page,
    ctx,
    'glass-light-playground-floating-toolbar-desktop',
    false
  );
}
