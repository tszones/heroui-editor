import { assert, trackErrors } from './support.mjs';
import {
  assertControlsFit,
  baseUrl,
  hoverFirstCell,
  open,
  overlay,
  snapshot,
} from './table-hover-support.mjs';

async function verifyHoverGeometry(page, before) {
  await hoverFirstCell(page);
  const hovered = await snapshot(page);
  assertControlsFit(hovered, 'desktop hover');
  assert(
    hovered.buttons.every(
      (button) => button.radius === '6px' && button.visualRadius === '6px'
    ),
    'desktop hover controls use rounded-md 6px'
  );
  const row = overlay(hovered, 'row');
  const column = overlay(hovered, 'column');
  assert(
    Math.abs(
      row.y + row.height / 2 - (hovered.cell.y + hovered.cell.height / 2)
    ) <= 2,
    'row rail vertically centered on row'
  );
  assert(
    row.x >= hovered.table.right + 4,
    'row rail sits outside the table border with a clear gap'
  );
  assert(
    column.bottom <= hovered.table.y - 2,
    'column rail sits above the table border with a clear gap'
  );
  assert(
    Math.abs(
      column.x + column.width / 2 - (hovered.cell.x + hovered.cell.width / 2)
    ) <= 2,
    'column rail centered on hovered column'
  );
  assert(
    before.table.x === hovered.table.x &&
      before.table.y === hovered.table.y &&
      before.table.width === hovered.table.width,
    'hover does not shift table layout'
  );
  assert(
    before.scrollWidth === hovered.scrollWidth,
    'hover adds no horizontal overflow'
  );
  return hovered;
}

async function verifyPointerBridge(page, hovered) {
  const rowButton = page.getByRole('button', {
    name: 'Insert row below',
    exact: true,
  });
  const buttonBox = await rowButton.boundingBox();
  await page.mouse.move(
    hovered.cell.x + hovered.cell.width / 2,
    hovered.cell.y + hovered.cell.height / 2
  );
  await page.mouse.move(
    buttonBox.x + buttonBox.width / 2,
    buttonBox.y + buttonBox.height / 2,
    { steps: 8 }
  );
  await page.waitForTimeout(220);
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 2,
    'pointer bridge keeps controls visible'
  );
  return rowButton;
}

async function verifyRowActions(page, before, rowButton) {
  await rowButton.click();
  await page.waitForTimeout(220);
  let state = await snapshot(page);
  assert(state.rows === before.rows + 1, 'row insert-below adds one row');
  assert(state.overlays.length === 2, 'controls stay after row insert');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(180);
  assert(
    (await snapshot(page)).rows === before.rows,
    'undo restores row count'
  );
  await page.keyboard.press('Control+Shift+z');
  await page.waitForTimeout(180);
  assert(
    (await snapshot(page)).rows === before.rows + 1,
    'redo restores inserted row'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(180);
  await hoverFirstCell(page);
  await page.getByRole('button', { name: 'Delete row', exact: true }).click();
  await page.waitForTimeout(200);
  state = await snapshot(page);
  assert(state.rows === before.rows - 1, 'delete row removes row');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(180);
  assert(
    (await snapshot(page)).rows === before.rows,
    'undo restores deleted row'
  );
}

async function verifyColumnActions(page, before) {
  await hoverFirstCell(page);
  await page
    .getByRole('button', { name: 'Insert column right', exact: true })
    .click();
  await page.waitForTimeout(200);
  assert(
    (await snapshot(page)).columns === before.columns + 1,
    'insert column right adds column'
  );
  await hoverFirstCell(page);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(200);
  assert(
    (await page.getByRole('alertdialog').count()) === 1,
    'delete column opens AlertDialog instead of deleting immediately'
  );
  assert(
    (await snapshot(page)).columns === before.columns + 1,
    'opening delete column dialog leaves the table unchanged'
  );
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.getByRole('alertdialog').count()) === 0 &&
      (await snapshot(page)).columns === before.columns + 1,
    'Cancel closes the dialog without deleting the column'
  );
  await hoverFirstCell(page);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(180);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  assert(
    (await page.getByRole('alertdialog').count()) === 0 &&
      (await snapshot(page)).columns === before.columns + 1,
    'Escape closes the dialog without deleting the column'
  );
  await hoverFirstCell(page);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(180);
  await page
    .getByRole('button', { name: 'Delete column', exact: true })
    .click();
  await page.waitForTimeout(260);
  assert(
    (await snapshot(page)).columns === before.columns,
    'confirming AlertDialog removes the column'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  assert(
    (await snapshot(page)).columns === before.columns + 1,
    'undo restores deleted column'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(200);
  assert(
    (await snapshot(page)).columns === before.columns,
    'undo restores inserted column'
  );
}

async function verifyKeyboard(page) {
  const firstCell = page.locator('.playground-editor td').first();
  await firstCell.click();
  await page.waitForTimeout(150);
  const colBefore = overlay(await snapshot(page), 'column').x;
  await page.keyboard.press('Tab');
  await page.waitForTimeout(160);
  const afterTab = await snapshot(page);
  assert(
    afterTab.overlays.length === 2,
    'Tab keeps controls visible on next cell'
  );
  assert(
    Math.abs(overlay(afterTab, 'column').x - colBefore) > 20,
    'Tab moves column rail to next column'
  );
  await page.keyboard.press('Shift+Tab');
  await page.waitForTimeout(160);
  const afterBack = await snapshot(page);
  assert(
    Math.abs(overlay(afterBack, 'column').x - colBefore) <= 2,
    'Shift+Tab returns column rail'
  );
  await hoverFirstCell(page);
  const insertButton = page.getByRole('button', {
    name: 'Insert row below',
    exact: true,
  });
  await insertButton.focus();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(180);
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 0,
    'Escape closes controls'
  );
  const focusedEditor = await page.evaluate(() =>
    Boolean(document.activeElement?.closest('[contenteditable="true"]'))
  );
  assert(focusedEditor, 'Escape returns focus to editor');
}

async function verifyToolbarMenu(page, before) {
  await page.locator('.playground-editor td').first().click();
  const actions = page.getByRole('button', {
    name: 'Table actions',
    exact: true,
  });
  assert(
    await actions.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        Math.round(rect.height) === 32 &&
        getComputedStyle(el).borderRadius === '6px'
      );
    }),
    'Table actions uses compact rounded-md 32px height'
  );
  await actions.click();
  await page.getByRole('menu').waitFor();
  const items = await page.getByRole('menuitem').allInnerTexts();
  assert(
    items.includes('Insert row above') && items.includes('Delete table'),
    'toolbar Table actions menu remains complete'
  );
  await page
    .getByRole('menuitem', { name: 'Insert row above', exact: true })
    .click();
  await page.waitForTimeout(200);
  assert(
    (await snapshot(page)).rows === before.rows + 1,
    'toolbar Table actions still edits table'
  );
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(180);
}

export async function verifyBaseline(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground');
  const insertMetrics = await page
    .getByRole('button', { name: 'Insert table', exact: true })
    .evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        radius: getComputedStyle(el).borderRadius,
      };
    });
  assert(
    insertMetrics.width === 32 &&
      insertMetrics.height === 32 &&
      insertMetrics.radius === '6px',
    'Insert table uses compact rounded-md 32px height'
  );
  const before = await snapshot(page);
  const hovered = await verifyHoverGeometry(page, before);
  report.checks.push(
    'hover rail geometry, safe spacing, no text overlap, no layout shift and no overflow verified'
  );
  const rowButton = await verifyPointerBridge(page, hovered);
  await verifyRowActions(page, before, rowButton);
  await verifyColumnActions(page, before);
  report.checks.push('real row/column edits, undo and redo verified');
  await verifyKeyboard(page);
  report.checks.push('Tab/Shift+Tab and Escape focus restoration verified');
  await verifyToolbarMenu(page, before);
  report.checks.push(
    'original toolbar Table actions menu still works; table-control buttons use rounded-md 6px and 32px height'
  );
  assert(errors.length === 0, 'baseline console errors: ' + errors.join(' ; '));
  await context.close();
}

async function verifyPropOff(page, toggle) {
  await toggle.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(140);
  await hoverFirstCell(page);
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 0,
    'prop false renders no hover controls'
  );
  const configBlock = page.locator('.playground-export-block').first();
  const codeBlock = page.locator('.playground-export-block').nth(1);
  const json = JSON.parse(await configBlock.locator('code').innerText());
  const code = await codeBlock.locator('code').innerText();
  assert(
    json.tableHoverActions === false,
    'Config JSON carries tableHoverActions false'
  );
  assert(
    code.includes('tableHoverActions={false}'),
    'generated TSX carries real tableHoverActions prop'
  );
  assert(
    !/(?:bun|npm|pnpm|yarn) (?:add|install)/.test(code),
    'generated code still has no install command'
  );
  await page.getByRole('button', { name: 'Copy JSX', exact: true }).click();
  await page.waitForTimeout(100);
  assert(
    (await page.evaluate(() => navigator.clipboard.readText())).includes(
      'tableHoverActions={false}'
    ),
    'Copy JSX includes tableHoverActions={false}'
  );
  return { configBlock, codeBlock };
}

async function verifyShareRoundTrip(context, page) {
  await page
    .getByRole('button', { name: 'Copy share URL', exact: true })
    .click();
  await page.waitForTimeout(100);
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  const shared = await context.newPage();
  await open(shared, shareUrl.slice(baseUrl.length));
  assert(
    !(await shared
      .getByRole('switch', { name: 'Table hover actions', exact: true })
      .isChecked()),
    'share URL restores tableHoverActions false'
  );
  await hoverFirstCell(shared);
  assert(
    (await shared.locator('[data-table-hover-actions]').count()) === 0,
    'shared page keeps controls off'
  );
  await shared.close();
  await page.bringToFront();
  await page.waitForTimeout(160);
}

async function verifyPropOn(page, toggle, blocks) {
  await toggle.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(140);
  await hoverFirstCell(page);
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 2,
    'prop true restores hover controls'
  );
  assert(
    !(await blocks.codeBlock.locator('code').innerText()).includes(
      'tableHoverActions'
    ),
    'default true prop is omitted from generated TSX'
  );
  assert(
    JSON.parse(await blocks.configBlock.locator('code').innerText())
      .tableHoverActions === true,
    'Config JSON carries true after re-enable'
  );
}

async function verifyReadOnly(page) {
  await page.goto(baseUrl + '/playground?preset=readonly', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.playground-editor [role="textbox"]').waitFor();
  await page.waitForTimeout(300);
  await hoverFirstCell(page);
  assert(
    (await page.locator('[data-table-hover-actions]').count()) === 0,
    'read-only hides hover controls'
  );
  assert(
    (await page
      .getByRole('button', { name: 'Table actions', exact: true })
      .count()) === 0,
    'read-only hides toolbar Table actions'
  );
}

export async function verifyPropSwitch(browser, report) {
  const context = await browser.newContext({
    viewport: { width: 1296, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = trackErrors(page);
  await open(page, '/playground');
  const toggle = page.getByRole('switch', {
    name: 'Table hover actions',
    exact: true,
  });
  assert(
    await toggle.isChecked(),
    'table hover actions default on in Playground'
  );
  const blocks = await verifyPropOff(page, toggle);
  await verifyShareRoundTrip(context, page);
  await verifyPropOn(page, toggle, blocks);
  report.checks.push(
    'Playground switch, config JSON, Copy JSX and share URL true/false verified'
  );
  await verifyReadOnly(page);
  report.checks.push(
    'read-only hides hover controls and toolbar table actions'
  );
  assert(
    errors.length === 0,
    'prop switch console errors: ' + errors.join(' ; ')
  );
  await context.close();
}
