import { runLocaleAndMatrixFlows } from './code-table-config-matrix.mjs';
import {
  codeState,
  expectDialogClosed,
  hoverFirstCell,
  open,
  openDeleteDialog,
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
  assert(copied.includes('longLine'), 'copy button copies no-wrap source');
  const exported = await readExport(page);
  assert(
    exported.json.codeBlockWrap === false,
    'JSON records codeBlockWrap false'
  );
  assert(
    exported.code.includes('codeBlockWrap={false}'),
    'generated TSX records codeBlockWrap={false}'
  );
  await page
    .getByRole('button', { name: 'Copy share URL', exact: true })
    .click();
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

async function verifyDeleteDialogCopyAndFocus(page) {
  await openDeleteDialog(page);
  const table = await tableInfo(page);
  assert(
    table.dialogs === 1 && table.columns === 2 && table.activeInDialog,
    'dialog opens before delete and moves focus inside'
  );
  const text = await page.getByRole('alertdialog').innerText();
  for (const copy of [
    'Delete column?',
    'This removes the current column from the table. You can undo the change.',
    'Cancel',
    'Delete column',
  ])
    assert(text.includes(copy), `dialog shows localized copy ${copy}`);
  await shot(page, 'desktop-delete-column-dialog');
}

async function verifyDialogDismissals(page) {
  await page.keyboard.press('Escape');
  await expectDialogClosed(page, 2, 'Escape closes without deleting');
  assert(
    (await tableInfo(page)).activeInEditor,
    'Escape restores focus to the editor cell'
  );
  for (const [name, message] of [
    ['Cancel', 'Cancel closes without deleting'],
    ['Close dialog', 'close trigger closes without deleting'],
  ]) {
    await openDeleteDialog(page);
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name, exact: true })
      .click();
    await expectDialogClosed(page, 2, message);
  }
  await openDeleteDialog(page);
  await page.mouse.click(10, 10);
  await expectDialogClosed(page, 2, 'backdrop click closes without deleting');
}

async function verifyConfirmAndLastColumn(page) {
  await openDeleteDialog(page);
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(320);
  let table = await tableInfo(page);
  assert(
    table.dialogs === 0 && table.columns === 1,
    'confirming AlertDialog deletes the column'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(320);
  assert((await tableInfo(page)).columns === 2, 'Undo restores the column');
  await openDeleteDialog(page);
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(320);
  await hoverFirstCell(page);
  const lastColumn = page.getByRole('button', {
    name: 'Delete column',
    exact: true,
  });
  assert(
    (await lastColumn.count()) === 1 && (await lastColumn.isDisabled()),
    'last remaining column disables delete-column control'
  );
  await lastColumn.click({ force: true });
  await page.waitForTimeout(180);
  table = await tableInfo(page);
  assert(
    table.dialogs === 0 && table.columns === 1 && table.exists,
    'last column protection keeps the table valid'
  );
  await page.locator('.playground-editor td').first().click();
  await page.waitForTimeout(100);
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(320);
  assert((await tableInfo(page)).columns === 2, 'Undo restores last column');
  report.checks.push(
    'delete column AlertDialog: focus, Escape, Cancel, close, backdrop, confirm, Undo and last-column protection verified'
  );
}

async function verifyTableHoverToggle(context, page, report, shared) {
  await toggleSwitch(page, 'Table hover actions', false);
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
  await page
    .getByRole('button', { name: 'Copy share URL', exact: true })
    .click();
  await page.waitForTimeout(100);
  shared.tableOffUrl = await page.evaluate(() =>
    navigator.clipboard.readText()
  );
  const sharedPage = await context.newPage();
  const errors = trackErrors(sharedPage);
  await open(sharedPage, shared.tableOffUrl);
  assert(
    !(await sharedPage
      .getByRole('switch', { name: 'Table hover actions', exact: true })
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
  await toggleSwitch(page, 'Table hover actions', true);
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
  await verifyDeleteDialogCopyAndFocus(page);
  await verifyDialogDismissals(page);
  await verifyConfirmAndLastColumn(page, report);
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
    'desktop-delete-column-dialog.jpg',
    'desktop-table-hover-actions-off.jpg',
    'zh-delete-column-dialog.jpg',
    'mobile-delete-column-dialog.jpg',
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
