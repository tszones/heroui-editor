import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  assertNoConsoleErrors,
  assertNoOverflow,
  assertPlacement,
  FLOATING,
  openPage,
  readGeometry,
  selectInExample,
  selectNearTop,
} from './floating-toolbar-position-support.mjs';
import { assert } from './support.mjs';

const TC = 'A few things worth sharing with the team.';
const FLOAT_TEXT = 'Select a few words in this sentence';

async function shot(page, shots, name) {
  if (shots) await page.screenshot({ path: join(shots, name) });
}

async function verifyIntroTheme(browser, baseUrl, preset, mode, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/docs/introduction',
    { preset, mode }
  );
  const theme = await page.evaluate(() => ({
    preset: document.documentElement.dataset.themePreset,
    resolved: document.documentElement.dataset.themeResolved,
  }));
  assert(
    theme.preset === preset && theme.resolved === mode,
    `intro ${preset} ${mode}: theme applied ${JSON.stringify(theme)}`
  );
  await selectInExample(page, 'seeded-editor', TC, 27);
  assertPlacement(`intro ${preset} ${mode}`, await readGeometry(page));
  await shot(page, shots, `after-intro-${preset}-${mode}.png`, true);
  if (preset === 'default' && mode === 'light') {
    await verifyIntroActions(page, shots, errors);
  }
  assertNoConsoleErrors(`intro ${preset} ${mode}`, errors);
  await assertNoOverflow(page, `intro ${preset} ${mode}`);
  await context.close();
}

async function verifyIntroActions(page, shots, errors) {
  const toolbar = page.locator(FLOATING);
  await toolbar.getByRole('button', { name: 'Bold', exact: true }).click();
  await page.waitForTimeout(120);
  assert(
    (await page.locator('[data-example="seeded-editor"] strong').count()) > 0,
    'bold applies to the selected range'
  );
  const italic = toolbar.getByRole('button', { name: 'Italic', exact: true });
  await italic.click();
  await page.waitForTimeout(120);
  const html = await page
    .locator('[data-example="seeded-editor"] [contenteditable="true"]')
    .innerHTML();
  assert(
    (await italic.getAttribute('aria-pressed')) === 'true' &&
      html.includes('italic'),
    'italic applies to the selected range'
  );
  await toolbar.getByRole('button', { name: 'Link', exact: true }).click();
  const input = page.locator('input[type="url"]');
  await input.waitFor({ timeout: 3000 });
  const linkGeometry = await readGeometry(page);
  assert(
    linkGeometry.count === 1 &&
      linkGeometry.toolbarRect.right <= linkGeometry.viewport.width,
    'link editor keeps the toolbar inside the viewport'
  );
  await input.fill('example.com');
  await input.press('Enter');
  await page.waitForTimeout(180);
  const href = await page
    .locator('[data-example="seeded-editor"] a')
    .first()
    .getAttribute('href');
  assert(href === 'https://example.com', `link applied: ${href}`);
  await page.mouse.wheel(0, 160);
  await page.waitForTimeout(180);
  assert(
    (await readGeometry(page)).count === 0,
    'scrolling dismisses the floating toolbar'
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await verifyResizeAndProse(page, shots);
  assertNoConsoleErrors('intro actions', errors);
}

async function verifyResizeAndProse(page, shots) {
  await selectInExample(page, 'seeded-editor', TC, 16);
  assertPlacement('intro pre-resize', await readGeometry(page));
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.waitForTimeout(250);
  const resized = await readGeometry(page);
  if (resized.count === 1) assertPlacement('intro after-resize', resized);
  await page.setViewportSize({ width: 1296, height: 900 });
  await page.waitForTimeout(150);
  const prose = page
    .locator('.docs-prose > p', { hasText: 'Start with a block editor' })
    .first();
  await prose.scrollIntoViewIfNeeded();
  const box = await prose.boundingBox();
  assert(box, 'prose paragraph box');
  await page.mouse.click(box.x + 2, box.y + 8);
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  for (let index = 0; index < 10; index += 1)
    await page.keyboard.press('ArrowRight');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(200);
  assert(
    (await readGeometry(page)).count === 0,
    'normal prose selection shows no editor toolbar'
  );
  await shot(page, shots, 'after-intro-formatted.png', true);
}

async function verifyZhIntro(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/zh-CN/docs/introduction',
    { preset: 'glass', mode: 'dark', locale: 'zh-CN' }
  );
  assert(
    (await page.evaluate(() => document.documentElement.lang)) === 'zh-CN',
    'zh-CN document language applied'
  );
  await selectInExample(page, 'seeded-editor', TC, 27);
  assertPlacement('zh-CN glass dark', await readGeometry(page));
  await page
    .locator(FLOATING)
    .getByRole('button', { name: '加粗', exact: true })
    .click();
  await page.waitForTimeout(120);
  assert(
    (await page.locator('[data-example="seeded-editor"] strong').count()) > 0,
    'localized bold action applies'
  );
  await shot(page, shots, 'after-intro-zh-CN-glass-dark.png', true);
  assertNoConsoleErrors('zh-CN intro', errors);
  await context.close();
}

async function verifyFloatingToolbarBasic(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/docs/floating-toolbar',
    { preset: 'glass', mode: 'light' }
  );
  await selectInExample(page, 'floating-toolbar', FLOAT_TEXT, 20);
  assertPlacement('floating-toolbar docs page', await readGeometry(page));
  await shot(page, shots, 'after-docs-floating-toolbar.png', true);
  await page
    .locator(FLOATING)
    .getByRole('button', { name: 'Bold', exact: true })
    .click();
  await page.waitForTimeout(120);
  assert(
    (await readGeometry(page)).count === 1 &&
      (await page.locator('[data-example="floating-toolbar"] strong').count()) >
        0,
    'toolbar remains usable after clicking an action'
  );
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.waitForTimeout(220);
  await selectInExample(page, 'floating-toolbar', FLOAT_TEXT, 20);
  assertPlacement('floating-toolbar after resize', await readGeometry(page));
  assertNoConsoleErrors('floating-toolbar docs', errors);
  await context.close();
}

async function verifyNearTop(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/docs/floating-toolbar',
    { preset: 'glass', mode: 'light' }
  );
  const editor = page.locator(
    `[data-example="floating-toolbar"] [contenteditable="true"]`
  );
  await selectNearTop(page, editor);
  assertPlacement('near-top flips below', await readGeometry(page), 'below');
  await shot(page, shots, 'after-floating-toolbar-near-top.png', true);
  assertNoConsoleErrors('near-top', errors);
  await context.close();
}

async function verifyNearBottom(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/docs/floating-toolbar',
    { preset: 'glass', mode: 'dark', height: 520 }
  );
  const editor = page.locator(
    `[data-example="floating-toolbar"] [contenteditable="true"]`
  );
  await editor.evaluate((element) => {
    const paragraph = element.querySelector('p').getBoundingClientRect();
    window.scrollBy(0, paragraph.bottom - window.innerHeight + 14);
  });
  await page.waitForTimeout(160);
  await selectInExample(page, 'floating-toolbar', FLOAT_TEXT, 20);
  assertPlacement(
    'near-bottom stays above and inside viewport',
    await readGeometry(page),
    'above'
  );
  await shot(page, shots, 'after-floating-toolbar-near-bottom.png', true);
  assertNoConsoleErrors('near-bottom', errors);
  await context.close();
}

async function verifyExamples(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/examples',
    { preset: 'glass', mode: 'dark' }
  );
  await page.locator('[data-example="seeded-editor"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(180);
  await selectInExample(page, 'seeded-editor', TC, 20);
  const geometry = await readGeometry(page);
  assertPlacement('examples seeded editor', geometry);
  assert(
    geometry.count === 1 && geometry.total > 1,
    `examples only one visible toolbar among mounted editors ${JSON.stringify({ visible: geometry.count, total: geometry.total })}`
  );
  await shot(page, shots, 'after-examples.png', true);
  await page
    .locator('[data-example="floating-toolbar"]')
    .scrollIntoViewIfNeeded();
  await page.waitForTimeout(160);
  await selectInExample(page, 'floating-toolbar', FLOAT_TEXT, 18);
  const second = await readGeometry(page);
  assertPlacement('examples second editor', second);
  assert(second.count === 1, 'examples keeps one visible toolbar');
  await page.mouse.click(10, 10);
  await page.waitForTimeout(160);
  const hidden = await page.evaluate((selector) => {
    return [...document.querySelectorAll(selector)].map((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        visibility: style.visibility,
        pointerEvents: style.pointerEvents,
        width: rect.width,
        height: rect.height,
      };
    });
  }, FLOATING);
  const intercepting = hidden.filter(
    (item) =>
      item.visibility !== 'hidden' &&
      item.pointerEvents !== 'none' &&
      item.width > 0 &&
      item.height > 0
  );
  assert(
    intercepting.length === 0,
    `hidden toolbars do not intercept clicks ${JSON.stringify(hidden)}`
  );
  assertNoConsoleErrors('examples', errors);
  await context.close();
}

async function verifyPlayground(browser, baseUrl, shots) {
  const { context, page, errors } = await openPage(
    browser,
    baseUrl,
    '/playground?preset=writing',
    { preset: 'default', mode: 'dark' }
  );
  const editable = page.locator('.playground-editor [contenteditable="true"]');
  await editable
    .locator('p')
    .first()
    .click({ position: { x: 80, y: 10 } });
  await page.keyboard.press('Home');
  await page.keyboard.down('Shift');
  for (let index = 0; index < 22; index += 1)
    await page.keyboard.press('ArrowRight');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(220);
  assertPlacement('playground editor', await readGeometry(page));
  await page
    .locator(FLOATING)
    .getByRole('button', { name: 'Bold', exact: true })
    .click();
  await page.waitForTimeout(120);
  assert(
    (await editable.locator('strong').count()) > 0,
    'playground bold action applies'
  );
  await shot(page, shots, 'after-playground.png', true);
  assertNoConsoleErrors('playground', errors);
  await context.close();
}

export async function verifyFloatingToolbarPositionFlow(
  browser,
  baseUrl,
  shots
) {
  if (shots) mkdirSync(shots, { recursive: true });
  for (const preset of ['default', 'glass']) {
    for (const mode of ['light', 'dark']) {
      await verifyIntroTheme(browser, baseUrl, preset, mode, shots);
    }
  }
  await verifyZhIntro(browser, baseUrl, shots);
  await verifyFloatingToolbarBasic(browser, baseUrl, shots);
  await verifyNearTop(browser, baseUrl, shots);
  await verifyNearBottom(browser, baseUrl, shots);
  await verifyExamples(browser, baseUrl, shots);
  await verifyPlayground(browser, baseUrl, shots);
}
