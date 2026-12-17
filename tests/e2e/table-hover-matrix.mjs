import { assert, trackErrors } from './support.mjs';
import {
  assertControlsFit,
  baseUrl,
  hoverFirstCell,
  open,
  overlay,
  shot,
  snapshot,
} from './table-hover-support.mjs';

async function captureTheme(browser, preset, mode, report) {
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
  await hoverFirstCell(page);
  const state = await snapshot(page);
  assertControlsFit(state, `theme ${preset} ${mode}`);
  const background = await page
    .locator('[data-table-hover-visual]')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const radii = await page.evaluate(() => ({
    hover: getComputedStyle(document.querySelector('[data-table-hover-visual]'))
      .borderRadius,
    insert: getComputedStyle(
      document.querySelector('button[aria-label="Insert table"]')
    ).borderRadius,
  }));
  assert(
    radii.hover === radii.insert,
    `${preset} ${mode} table and hover controls share the theme radius`
  );
  assert(
    !/rgba\(0, 0, 0, 0\)|transparent/.test(background),
    `${preset} ${mode} controls have a visible surface`
  );
  const name = `desktop-${preset}-${mode}`;
  await shot(page, name);
  report.screenshots.push(`${name}.jpg`);
  assert(
    errors.length === 0,
    `theme ${preset} ${mode} errors: ` + errors.join(' ; ')
  );
  await context.close();
}

async function captureMobile(browser, width, locale, mode, report) {
  const prefix = locale === 'zh-CN' ? '/zh-CN' : '';
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ mode, locale }) => {
      localStorage.setItem(
        'heroui-editor-theme',
        JSON.stringify({ preset: 'default', mode })
      );
      localStorage.setItem('heroui-editor-locale', locale);
    },
    { mode, locale }
  );
  await open(page, `${prefix}/playground`);
  await page.locator('.playground-editor td').first().tap();
  await page.waitForTimeout(180);
  const state = await snapshot(page);
  assertControlsFit(state, `${locale} ${width} ${mode}`);
  assert(
    overlay(state, 'row').right <= width && overlay(state, 'column').x >= 0,
    'mobile controls fit viewport'
  );
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    ),
    'mobile page has no horizontal overflow'
  );
  const label = locale === 'zh-CN' ? '在下方插入行' : 'Insert row below';
  const button = page.getByRole('button', { name: label, exact: true });
  assert(
    (await button.count()) === 1,
    `mobile localized control label ${label}`
  );
  await button.tap();
  await page.waitForTimeout(200);
  const name = `mobile-${locale}-${width}-${mode}`;
  await shot(page, name);
  report.screenshots.push(`${name}.jpg`);
  assert(
    errors.length === 0,
    `mobile ${locale} ${width} ${mode} errors: ` + errors.join(' ; ')
  );
  await context.close();
}

async function verifyWideTable(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground');
  await page.locator('.playground-editor td').first().tap();
  await page.waitForTimeout(150);
  for (let index = 0; index < 4; index += 1) {
    await page
      .getByRole('button', { name: 'Insert column right', exact: true })
      .tap();
    await page.waitForTimeout(130);
  }
  const wide = await page.evaluate(() => {
    const table = document.querySelector('.playground-editor table');
    const wrapper = table.parentElement;
    return {
      columns: table.rows[0].cells.length,
      wrapperWidth: wrapper.clientWidth,
      wrapperScroll: wrapper.scrollWidth,
      pageWidth: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    };
  });
  assert(wide.columns === 6, 'four quick inserts produce six columns');
  assert(
    wide.wrapperScroll > wide.wrapperWidth,
    'wide table scrolls inside its wrapper'
  );
  assert(
    wide.pageWidth <= wide.viewport + 1,
    'wide table does not overflow the page'
  );
  await page.evaluate(() => {
    const wrapper = document.querySelector(
      '.playground-editor table'
    ).parentElement;
    wrapper.scrollLeft = wrapper.scrollWidth - wrapper.clientWidth;
  });
  await page.waitForTimeout(180);
  const point = await page.evaluate(() => {
    const container = document.querySelector(
      '.playground-editor [data-editor-scroll]:not([role="toolbar"])'
    );
    const bounds = container.getBoundingClientRect();
    const cell = [...document.querySelectorAll('.playground-editor td')].find(
      (node) => {
        const rect = node.getBoundingClientRect();
        return rect.left > bounds.left + 4 && rect.right < bounds.right - 4;
      }
    );
    const rect = cell.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + 18 };
  });
  await page.touchscreen.tap(point.x, point.y);
  await page.waitForTimeout(180);
  const state = await snapshot(page);
  assertControlsFit(state, 'wide table');
  await shot(page, 'wide-table-360');
  report.screenshots.push('wide-table-360.jpg');
  report.checks.push(
    'wide table scrolls inside its wrapper; 44px touch targets avoid text and narrow layout has no document overflow'
  );
  assert(errors.length === 0, 'wide table errors: ' + errors.join(' ; '));
  await context.close();
}

export async function captureThemeMatrix(browser, report) {
  for (const preset of ['default', 'glass', 'brutalism', 'mouve'])
    for (const mode of ['light', 'dark'])
      await captureTheme(browser, preset, mode, report);
}

export async function captureMobileMatrix(browser, report) {
  for (const width of [390, 360])
    for (const locale of ['en', 'zh-CN'])
      for (const mode of ['light', 'dark'])
        await captureMobile(browser, width, locale, mode, report);
}

export async function captureWideTable(browser, report) {
  await verifyWideTable(browser, report);
}

export async function verifyBoundaries(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground');
  for (let index = 0; index < 4; index += 1) {
    await hoverFirstCell(page);
    const button = page.getByRole('button', {
      name: 'Delete row',
      exact: true,
    });
    if ((await button.count()) === 0) break;
    await button.click();
    await page.waitForTimeout(160);
  }
  assert(
    (await page.locator('.playground-editor table').count()) === 0,
    'deleting the last row removes the table'
  );
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 0,
    'controls clear after table removal'
  );
  for (let index = 0; index < 4; index += 1) {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(140);
  }
  assert(
    (await page.locator('.playground-editor table tr').count()) === 4,
    'undo restores the deleted table'
  );
  await hoverFirstCell(page);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(180);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(240);
  assert(
    (await snapshot(page)).columns === 1,
    'deleting down to one column leaves a valid table'
  );
  await hoverFirstCell(page);
  const lastColumnDelete = page.getByRole('button', {
    name: 'Delete column',
    exact: true,
  });
  assert(
    (await lastColumnDelete.count()) === 1 &&
      (await lastColumnDelete.isDisabled()),
    'delete-column control is disabled when only one column remains'
  );
  await lastColumnDelete.click({ force: true });
  await page.waitForTimeout(180);
  assert(
    (await page.getByRole('alertdialog').count()) === 0 &&
      (await snapshot(page)).columns === 1 &&
      (await page.locator('.playground-editor table').count()) === 1,
    'last column protection keeps the table intact'
  );
  await page.locator('.playground-editor td').first().click();
  await page.waitForTimeout(100);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(240);
  assert(
    (await snapshot(page)).columns === 2 &&
      (await page.locator('.playground-editor table tr').count()) === 4,
    'undo restores the column after confirmation deletion'
  );
  report.checks.push(
    'single-row deletion removes the table cleanly; the last column is protected and undo restores it'
  );
  assert(errors.length === 0, 'boundary console errors: ' + errors.join(' ; '));
  await context.close();
}
