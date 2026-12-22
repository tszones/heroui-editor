import {
  baseUrl,
  codeState,
  expectColumns,
  hoverFirstCell,
  open,
  openColumnMenu,
  readExport,
  shot,
  tableInfo,
} from './code-table-config-support.mjs';
import { assert, trackErrors } from './support.mjs';

async function zhFlow(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() =>
    localStorage.setItem('heroui-editor-locale', 'zh-CN')
  );
  await open(page, '/zh-CN/playground');
  const wrapSwitch = page.getByRole('switch', {
    name: '代码块自动换行',
    exact: true,
  });
  assert(await wrapSwitch.isChecked(), 'Chinese codeBlockWrap switch label');
  await openColumnMenu(page, '第 1 列的操作');
  const text = await page.getByRole('menu').first().innerText();
  for (const copy of ['在右侧插入列', '列宽', '删除列'])
    assert(text.includes(copy), `Chinese menu copy ${copy}`);
  await shot(page, 'zh-column-menu');
  await page.keyboard.press('Escape');
  await expectColumns(page, 2, 'Escape closes the Chinese menu');
  assert(
    errors.length === 0,
    'Chinese flow console errors: ' + errors.join(' ; ')
  );
  report.checks.push('zh-CN labels of the column menu verified');
  await context.close();
}

async function themeCase(browser, report, preset, mode) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ preset, mode }) =>
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset, mode })
      ),
    { preset, mode }
  );
  await open(page, '/playground');
  const info = await page.evaluate(() => ({
    preset: document.documentElement.dataset.themePreset,
    mode: document.documentElement.dataset.themeResolved,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    code: getComputedStyle(
      document.querySelector('.playground-editor code.heroui-code-block')
    ).whiteSpace,
  }));
  assert(
    info.preset === preset && info.mode === mode,
    `${preset} ${mode} active`
  );
  assert(
    !info.overflow && info.code === 'pre-wrap',
    `${preset} ${mode} desktop no overflow and wrapped code`
  );
  await shot(page, `desktop-${preset}-${mode}`);
  report.screenshots.push(`desktop-${preset}-${mode}.jpg`);
  assert(
    errors.length === 0,
    `${preset} ${mode} errors: ${errors.join(' ; ')}`
  );
  await context.close();
}

async function themeFlow(browser, report) {
  for (const preset of ['default', 'glass', 'brutalism'])
    for (const mode of ['light', 'dark'])
      await themeCase(browser, report, preset, mode);
  report.checks.push(
    'default/glass/brutalism light/dark desktop: no overflow and zero console errors'
  );
}

async function mobileCodeCase(page) {
  const state = await codeState(page);
  assert(
    state.whiteSpace === 'pre' &&
      state.scrollWidth > state.clientWidth + 1 &&
      !state.pageOverflow,
    'mobile no-wrap code scrolls inside the block without page overflow'
  );
}

async function mobileMenuCase(page) {
  const cell = page.locator('.playground-editor td').first();
  await cell.scrollIntoViewIfNeeded();
  await cell.tap();
  await page.waitForTimeout(220);
  assert((await tableInfo(page)).overlays === 2, 'a tap shows both handles');
  const handle = page.getByRole('button', {
    name: 'Actions for column 1',
    exact: true,
  });
  const hit = await handle.boundingBox();
  assert(
    hit && hit.width >= 44 && hit.height >= 44,
    `the column handle takes a finger: ${JSON.stringify(hit)}`
  );
  await handle.tap();
  await page.getByRole('menu').first().waitFor();
  await page.waitForTimeout(400);
  const fits = await page.evaluate(() => {
    const menu = document
      .querySelector('[role="menu"]')
      .getBoundingClientRect();
    return (
      menu.left >= -1 &&
      menu.right <= window.innerWidth + 1 &&
      document.documentElement.scrollWidth <= window.innerWidth + 1
    );
  });
  assert(fits, 'the menu fits a phone');
  await shot(page, 'mobile-column-menu');
  await page.keyboard.press('Escape');
  await expectColumns(page, 2, 'the menu closes and changes nothing');
}

async function mobileFlow(browser, report, shared) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, shared.codeOffUrl);
  await mobileCodeCase(page);
  await mobileMenuCase(page);
  await open(page, shared.tableOffUrl);
  await page.locator('.playground-editor td').first().tap();
  await page.waitForTimeout(220);
  assert(
    (await tableInfo(page)).overlays === 0,
    'mobile coarse pointer respects tableHoverActions off'
  );
  assert(errors.length === 0, 'mobile console errors: ' + errors.join(' ; '));
  report.checks.push(
    'mobile 390px coarse pointer: 44px hit target, no-wrap scroll, menu fit, hover switch off'
  );
  await context.close();
}

async function readOnlyFlow(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground?preset=readonly');
  await hoverFirstCell(page);
  const table = await tableInfo(page);
  assert(
    table.overlays === 0 && table.dialogs === 0 && table.exists,
    'read-only hides hover column controls and dialogs'
  );
  assert(
    (await readExport(page)).json.readOnly === true,
    'read-only preset still exports config JSON'
  );
  assert(
    errors.length === 0,
    'read-only console errors: ' + errors.join(' ; ')
  );
  report.checks.push('read-only keeps table visible without hover actions');
  await context.close();
}

export async function runLocaleAndMatrixFlows(browser, report, shared) {
  await zhFlow(browser, report);
  await themeFlow(browser, report);
  await mobileFlow(browser, report, shared);
  await readOnlyFlow(browser, report);
}
