import { runLocaleAndMatrixFlows } from './code-table-config-matrix.mjs';
import {
  codeState,
  expectColumns,
  hoverFirstCell,
  open,
  openColumnMenu,
  readExport,
  saveReport,
  shot,
  tableInfo,
  toggleSwitch,
} from './code-table-config-support.mjs';
import { assert, launchBrowser, trackErrors } from './support.mjs';

async function verifyCodeWrapDefault(page) {
  const wrapSwitch = page.getByRole('switch', {
    name: 'Code block wrapping',
    exact: true,
  });
  assert(await wrapSwitch.isChecked(), 'code block wrapping defaults on');
  const state = await codeState(page);
  assert(state, 'code block exists in Playground seed');
  assert(
    state.whiteSpace === 'pre-wrap' &&
      state.overflowWrap === 'anywhere' &&
      state.scrollWidth <= state.clientWidth + 1 &&
      !state.pageOverflow,
    'wrapped code block wraps long lines without horizontal overflow'
  );
  assert(
    state.spans > 0 && state.copyButtons >= 1,
    'Prism highlighting and copy control render inside wrapped code'
  );
  await shot(page, 'desktop-code-wrap-default');
}

async function verifyNoWrapLive(page, report, shared) {
  await toggleSwitch(page, 'Code block wrapping', false);
  const state = await codeState(page);
  assert(
    state.whiteSpace === 'pre' &&
      state.overflowWrap === 'normal' &&
      state.overflowX === 'auto' &&
      state.scrollWidth > state.clientWidth + 1 &&
      state.scrollLeft > 0 &&
      !state.pageOverflow,
    'no-wrap code block keeps long lines scrollable without page overflow'
  );
  assert(
    state.spans > 0 && state.copyButtons >= 1,
    'highlighting and controls still work when wrapping is off'
  );
  await page
    .locator(
      '.playground-editor [data-code-header] button[aria-label="Copy code"]'
    )
    .first()
    .click();
  await page.waitForTimeout(120);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert(copied.includes('reviewers'), 'copy button copies no-wrap source');
  const exported = await readExport(page);
  assert(
    exported.json.codeBlockWrap === false,
    'JSON records codeBlockWrap false'
  );
  assert(
    exported.code.includes('codeBlockWrap={false}'),
    'generated TSX records codeBlockWrap={false}'
  );
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  await page.waitForTimeout(100);
  shared.codeOffUrl = await page.evaluate(() => navigator.clipboard.readText());
  assert(shared.codeOffUrl.includes('config='), 'share URL stores config');
  await shot(page, 'desktop-code-nowrap');
  await toggleSwitch(page, 'Code block wrapping', true);
  const live = await codeState(page);
  assert(
    live.whiteSpace === 'pre-wrap' && live.scrollWidth <= live.clientWidth + 1,
    'toggling wrapping back on updates existing blocks live'
  );
  assert(
    (await readExport(page)).json.codeBlockWrap === true,
    'JSON returns to codeBlockWrap true'
  );
  report.checks.push(
    'codeBlockWrap default/no-wrap, live toggle, highlighting, copy, JSON and TSX verified'
  );
}

async function verifySharedCodeOff(context, shareUrl) {
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, shareUrl);
  const wrapSwitch = page.getByRole('switch', {
    name: 'Code block wrapping',
    exact: true,
  });
  assert(!(await wrapSwitch.isChecked()), 'share URL restores wrap false');
  const state = await codeState(page);
  assert(
    state.whiteSpace === 'pre' && state.scrollWidth > state.clientWidth + 1,
    'restored page keeps no-wrap scrolling'
  );
  assert(errors.length === 0, 'shared config page has no console errors');
  await page.close();
}

const deleteColumn = (page) =>
  page.getByRole('menuitem', { name: 'Delete column', exact: true });

async function verifyColumnMenu(page) {
  await openColumnMenu(page);
  const table = await tableInfo(page);
  assert(
    table.dialogs === 0 && table.columns === 3 && table.activeInMenu,
    'the handle opens a menu that has the focus'
  );
  await shot(page, 'desktop-column-menu');
  await page.keyboard.press('Escape');
  await expectColumns(page, 3, 'Escape closes the menu and changes nothing');
  assert(
    (await tableInfo(page)).activeInEditor,
    'Escape puts the focus back in the editor'
  );
}

async function verifyDeleteAndLastColumn(page, report) {
  await openColumnMenu(page);
  await deleteColumn(page).click();
  await expectColumns(page, 2, 'a column goes at once, without a question');
  await page.keyboard.press('Control+z');
  await expectColumns(page, 3, 'one undo brings the column back');
  await page.keyboard.press('Control+Shift+z');
  await expectColumns(page, 2, 'redo removes it again');
  await openColumnMenu(page);
  await deleteColumn(page).click();
  await expectColumns(page, 1, 'a second column goes the same way');
  await openColumnMenu(page);
  assert(
    (await deleteColumn(page).count()) === 0,
    'the last column cannot be deleted by itself'
  );
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expectColumns(page, 2, 'undo brings back the second column');
  await page.keyboard.press('Control+z');
  await expectColumns(page, 3, 'undo restores the table');
  report.checks.push(
    'column menu: focus, Escape, delete without a dialog, one undo step, last column kept'
  );
}

async function verifyTableHoverToggle(context, page, report, shared) {
  await toggleSwitch(page, 'Table handles', false);
  await hoverFirstCell(page);
  assert(
    (await tableInfo(page)).overlays === 0,
    'tableHoverActions off hides hover controls'
  );
  const exported = await readExport(page);
  assert(
    exported.json.tableHoverActions === false &&
      exported.code.includes('tableHoverActions={false}'),
    'tableHoverActions off is reflected in JSON and TSX'
  );
  await shot(page, 'desktop-table-hover-actions-off');
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  await page.waitForTimeout(100);
  shared.tableOffUrl = await page.evaluate(() =>
    navigator.clipboard.readText()
  );
  const sharedPage = await context.newPage();
  const errors = trackErrors(sharedPage);
  await open(sharedPage, shared.tableOffUrl);
  assert(
    !(await sharedPage
      .getByRole('switch', { name: 'Table handles', exact: true })
      .isChecked()),
    'share URL restores tableHoverActions false'
  );
  await hoverFirstCell(sharedPage);
  assert(
    (await tableInfo(sharedPage)).overlays === 0,
    'shared page keeps hover column controls hidden'
  );
  assert(errors.length === 0, 'shared table config page has no console errors');
  await sharedPage.close();
  await page.bringToFront();
  await page.waitForTimeout(160);
  await toggleSwitch(page, 'Table handles', true);
  await hoverFirstCell(page);
  assert(
    (await tableInfo(page)).overlays === 2,
    'tableHoverActions on restores row and column controls'
  );
  report.checks.push(
    'table hover switch, JSON/TSX and share URL off/on verified'
  );
}

async function desktopFlow(browser, report, shared) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground');
  await verifyCodeWrapDefault(page);
  await verifyNoWrapLive(page, report, shared);
  await verifySharedCodeOff(context, shared.codeOffUrl);
  await page.bringToFront();
  await page.waitForTimeout(160);
  await verifyColumnMenu(page);
  await verifyDeleteAndLastColumn(page, report);
  await verifyTableHoverToggle(context, page, report, shared);
  assert(
    errors.length === 0,
    'desktop flow console errors: ' + errors.join(' ; ')
  );
  await context.close();
}

const report = {
  checks: [],
  screenshots: [
    'desktop-code-wrap-default.jpg',
    'desktop-code-nowrap.jpg',
    'desktop-column-menu.jpg',
    'desktop-table-hover-actions-off.jpg',
    'zh-column-menu.jpg',
    'mobile-column-menu.jpg',
  ],
  consoleErrors: [],
};
const shared = { codeOffUrl: null, tableOffUrl: null };
const browser = await launchBrowser();
try {
  await saveReport(report);
  await desktopFlow(browser, report, shared);
  await runLocaleAndMatrixFlows(browser, report, shared);
  await saveReport(report);
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
