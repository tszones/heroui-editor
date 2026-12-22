import { mkdirSync, writeFileSync } from 'node:fs';
import {
  assertMenuLayout,
  menuMetrics,
  openMenuFrom,
  scrollMenuToBottom,
} from './block-menu-support.mjs';
import { assert, launchBrowser, trackErrors } from './support.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5273';
const output =
  process.env.BLOCK_MENU_ARTIFACTS ??
  new URL('../../../../artifacts/block-menu/', import.meta.url).pathname;
mkdirSync(output, { recursive: true });
const browser = await launchBrowser();
const checks = [];

async function openPage(width, height, options = {}) {
  const {
    preset = 'default',
    mode = 'light',
    touch = false,
    locale = 'en',
    reducedMotion = 'no-preference',
    path = `${locale === 'zh-CN' ? '/zh-CN' : ''}/playground?preset=full`,
  } = options;
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    colorScheme: mode,
    reducedMotion,
  });
  await context.addInitScript(
    ({ preset, mode }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      );
    },
    { preset, mode }
  );
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  return { context, page, errors };
}

async function homeEditor(page) {
  const editor = page
    .locator('.playground-editor [contenteditable="true"]')
    .first();
  await editor.waitFor({ timeout: 30000 });
  await page.evaluate(() => document.fonts?.ready);
  return editor;
}

async function homeCase(name, width, height, options = {}) {
  const { context, page, errors } = await openPage(width, height, options);
  try {
    const editor = await homeEditor(page);
    const block = editor.locator('h2').first();
    const { grip, menu } = await openMenuFrom(page, block, {
      touch: options.touch,
    });
    const metrics = await assertMenuLayout(page, name, {
      expectedGroups:
        options.locale === 'zh-CN'
          ? ['移动', '在下方插入']
          : ['Move', 'Insert below'],
    });
    const names = metrics.itemNames;
    const zh = options.locale === 'zh-CN';
    assert(
      names[0] === (zh ? '上移' : 'Move up') &&
        names[1] === (zh ? '下移' : 'Move down'),
      name + ': move names'
    );
    assert(
      names.includes(zh ? '在下方插入标题 1' : 'Insert Heading 1 below') &&
        names.includes(zh ? '在下方插入表格' : 'Insert Table below') &&
        names.includes(zh ? '在下方插入图片' : 'Insert Image below'),
      name + ': insert accessible names'
    );
    const visibleLabels = await page
      .locator('[role="menuitem"] [data-slot="label"]')
      .allTextContents();
    assert(
      visibleLabels.includes(zh ? '标题 1' : 'Heading 1') &&
        !visibleLabels.some((t) => t.includes(zh ? '在下方插入' : 'below')),
      name + ': insert labels stay concise'
    );
    await page.screenshot({ path: `${output}after-${name}.png` });
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'detached' });
    await page.waitForTimeout(120);
    assert(
      await grip.evaluate((el) => el === document.activeElement),
      name + ': focus returns to grip'
    );
    assert(errors.length === 0, name + ': browser errors ' + errors.join('\n'));
    checks.push(`${name}: layout/icons/groups/focus`);
  } finally {
    await context.close();
  }
}

async function pointerActionCase() {
  const { context, page, errors } = await openPage(1296, 900);
  try {
    const editor = await homeEditor(page);
    const tags = () =>
      editor.evaluate((el) => [...el.children].map((child) => child.tagName));
    const heading = editor.locator(':scope > h2').first();
    const { menu } = await openMenuFrom(page, heading);
    await page
      .getByRole('menuitem', { name: 'Move down', exact: true })
      .click();
    await menu.waitFor({ state: 'detached' });
    await page.waitForTimeout(150);
    assert((await tags())[0] === 'P', 'move down reorders heading');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(150);
    assert((await tags())[0] === 'H2', 'undo restores heading');

    const second = await openMenuFrom(page, heading);
    await page
      .getByRole('menuitem', { name: 'Insert Heading 1 below', exact: true })
      .click();
    await second.menu.waitFor({ state: 'detached' });
    await page.waitForTimeout(150);
    assert((await tags()).includes('H1'), 'insert heading below');
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(150);
    assert(
      errors.length === 0,
      'pointer actions browser errors ' + errors.join('\n')
    );
    checks.push('pointer actions: move down, insert heading, undo');
  } finally {
    await context.close();
  }
}

async function keyboardActionCase() {
  const { context, page, errors } = await openPage(1296, 900);
  try {
    const editor = await homeEditor(page);
    const tags = () =>
      editor.evaluate((el) => [...el.children].map((child) => child.tagName));
    await editor.locator(':scope > p').first().click();
    await page.keyboard.press('Alt+Shift+KeyB');
    const grip = page
      .getByRole('button', { name: /Block actions|块操作/ })
      .first();
    assert(
      await grip.evaluate((el) => el === document.activeElement),
      'Alt+Shift+B focuses grip'
    );
    await page.keyboard.press('Enter');
    await page.getByRole('menu').waitFor();
    await page.waitForTimeout(120);
    assert(
      (await page.evaluate(() =>
        document.activeElement?.getAttribute('role')
      )) === 'menuitem',
      'keyboard opens menu on first item'
    );
    await page.keyboard.press('ArrowDown');
    assert(
      (await page.evaluate(() =>
        document.activeElement?.getAttribute('aria-label')
      )) === 'Move down',
      'ArrowDown navigates menu'
    );
    await page.keyboard.press('Escape');
    await page.getByRole('menu').waitFor({ state: 'detached' });
    await page.waitForTimeout(120);
    assert(
      await grip.evaluate((el) => el === document.activeElement),
      'Escape closes and restores grip focus'
    );

    const beforeArrow = await tags();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
    assert(
      JSON.stringify(await tags()) !== JSON.stringify(beforeArrow),
      'ArrowDown on grip moves block'
    );
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(150);
    assert(
      JSON.stringify(await tags()) === JSON.stringify(beforeArrow),
      'undo restores grip arrow move'
    );
    assert(
      errors.length === 0,
      'keyboard actions browser errors ' + errors.join('\n')
    );
    checks.push('keyboard: open, arrows, Escape focus, grip ArrowDown, undo');
  } finally {
    await context.close();
  }
}

async function touchActionCase() {
  const { context, page, errors } = await openPage(360, 800, { touch: true });
  try {
    const editor = await homeEditor(page);
    const block = editor.locator('h2').first();
    const { menu } = await openMenuFrom(page, block, { touch: true });
    await assertMenuLayout(page, 'touch-360-action');
    const tablesBefore = await editor.locator('table').count();
    const bottom = await scrollMenuToBottom(page);
    assert(bottom.atBottom, 'touch menu scrolls');
    const tableItem = page.getByRole('menuitem', {
      name: 'Insert Table below',
      exact: true,
    });
    await tableItem.tap();
    await menu.waitFor({ state: 'detached' });
    await page.waitForTimeout(200);
    const tablesAfter = await editor.locator('table').count();
    assert(tablesAfter === tablesBefore + 1, 'touch action inserts table');
    assert(errors.length === 0, 'touch browser errors ' + errors.join('\n'));
    checks.push('touch 360: scroll and select action');
  } finally {
    await context.close();
  }
}

async function docsCase(name, width, height, options = {}) {
  const { context, page, errors } = await openPage(width, height, {
    ...options,
    path: '/docs/blocks',
  });
  try {
    const editor = page
      .locator('[contenteditable="true"]', {
        hasText: 'Hover or tap this paragraph',
      })
      .first();
    await editor.waitFor({ timeout: 30000 });
    await editor.scrollIntoViewIfNeeded();
    const block = editor.locator('p', { hasText: 'Hover or tap' }).first();
    const { menu } = await openMenuFrom(page, block, {
      touch: options.touch,
    });
    await assertMenuLayout(page, name);
    await page.screenshot({ path: `${output}after-${name}.png` });
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'detached' });
    assert(errors.length === 0, name + ': browser errors ' + errors.join('\n'));
    checks.push(`${name}: docs block example menu`);
  } finally {
    await context.close();
  }
}

async function motionCase() {
  const normal = await openPage(1296, 900);
  try {
    const editor = await homeEditor(normal.page);
    // The animation is over, and its name gone, by the time the menu is read.
    await normal.page.evaluate(() => {
      window.started = [];
      document.addEventListener(
        'animationstart',
        ({ target, animationName }) => {
          if (target.closest('[data-slot="popover"], [data-trigger]'))
            window.started.push(animationName);
        }
      );
    });
    const { menu } = await openMenuFrom(
      normal.page,
      editor.locator('h2').first()
    );
    const metrics = await menuMetrics(normal.page);
    const started = await normal.page.evaluate(() => window.started);
    assert(started.length > 0, 'popover keeps enter animation');
    assert(metrics.withinViewport, 'animated popover stays in viewport');
    await normal.page.keyboard.press('Escape');
    await menu.waitFor({ state: 'detached' });
  } finally {
    await normal.context.close();
  }
  const reduced = await openPage(1296, 900, { reducedMotion: 'reduce' });
  try {
    const editor = await homeEditor(reduced.page);
    await editor.locator('h2').first().hover();
    const grip = reduced.page
      .getByRole('button', { name: /Block actions|块操作/ })
      .first();
    await grip.waitFor();
    await grip.click();
    await reduced.page.getByRole('menu').waitFor();
    const metrics = await menuMetrics(reduced.page);
    assert(
      metrics.popAnimation === 'none',
      'reduced motion disables popover animation'
    );
    checks.push('motion: popover animation and reduced-motion');
  } finally {
    await reduced.context.close();
  }
}

try {
  await homeCase('desktop-1296-light', 1296, 900);
  await homeCase('desktop-1296-dark', 1296, 900, { mode: 'dark' });
  await homeCase('mobile-390-light', 390, 844, { touch: true });
  await homeCase('mobile-390-dark', 390, 844, { touch: true, mode: 'dark' });
  await homeCase('mobile-360-light', 360, 800, { touch: true });
  await homeCase('short-1296x640-light', 1296, 640);
  await homeCase('zh-desktop-1296-light', 1296, 900, { locale: 'zh-CN' });
  await pointerActionCase();
  await keyboardActionCase();
  await touchActionCase();
  await docsCase('docs-desktop-1296-light', 1296, 900);
  await docsCase('docs-mobile-360-light', 360, 800, { touch: true });
  await motionCase();
} finally {
  writeFileSync(
    `${output}verify.json`,
    JSON.stringify({ base, checks }, null, 2)
  );
  await browser.close();
}
