/** Handles, menus, dragging, merging and cell selection in a real browser. */
import { assert } from './support.mjs';
import {
  assertEqual,
  boxOf,
  choose,
  click,
  edges,
  engine,
  grip,
  gripCenter,
  hover,
  launchEngine,
  openGrip,
  openTables,
  press,
  read,
  saved,
  settle,
  undo,
} from './table-tools-support.mjs';

const browser = await launchEngine();
const passed = [];
const step = (name) => passed.push(name);
const column = (rows, x) => rows.map((row) => row[x]);
const frames = (page) => page.locator('[data-table-selection]').count();
const live = (page) => page.locator('[data-editor-announcer]').innerText();

async function checkInsert() {
  const { page, errors, context } = await openTables(browser);
  await hover(page, 'Owner 2');
  const dot = page.getByRole('button', { name: 'Insert row below' });
  const spot = await dot.boundingBox();
  // Both halves of the dot belong to it, though the lower one is on row 3.
  for (const part of [0.2, 0.9, 0.5]) {
    await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height * part);
    await settle(page);
    assertEqual((await dot.boundingBox()).y, spot.y, 'the dot stays');
  }
  await dot.click();
  await settle(page);
  assertEqual((await read(page)).length, 5, 'rows');
  assertEqual((await read(page))[3], ['', '', '', ''], 'the new row is below');
  await page.keyboard.type('new');
  assertEqual((await read(page))[3][1], 'new', 'the caret is in the new row');
  await hover(page, 'Owner 2');
  await page.getByRole('button', { name: 'Insert column right' }).click();
  await settle(page);
  assertEqual(column(await read(page), 2), ['', '', '', '', ''], 'new column');
  await undo(page, 2);
  step('the dots insert a row and a column');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkMenus() {
  const { page, errors, context } = await openTables(browser);
  const before = await read(page);
  await openGrip(page, 'Owner 2', 'column');
  await page.keyboard.press('Escape');
  await page.locator('[role=textbox]:focus').waitFor();
  await page.keyboard.press('Delete');
  assertEqual(
    column(await read(page), 1),
    ['', '', '', ''],
    'the keys reach the selected column after Escape'
  );
  await undo(page);
  await openGrip(page, 'Owner 2', 'column');
  assertEqual(
    await page.locator('[data-table-selection]').count(),
    1,
    'column is selected'
  );
  await choose(page, 'Duplicate column');
  assertEqual(column(await read(page), 2), column(before, 1), 'copied column');
  await undo(page);
  assertEqual(await read(page), before, 'one undo');
  await openGrip(page, 'Owner 2', 'row');
  await choose(page, 'Delete row');
  assertEqual(
    await read(page),
    before.filter((_, y) => y !== 2),
    'row is gone'
  );
  await undo(page);
  await openGrip(page, 'Owner 2', 'column');
  await choose(page, 'Background', 'Amber');
  const cells = (await saved(page)).children.map((row) => row.children[1]);
  assert(
    cells.every(({ backgroundColor }) => backgroundColor),
    'cells have no background'
  );
  await openGrip(page, 'Owner 2', 'column');
  await page.keyboard.press('Escape');
  await settle(page);
  assertEqual(
    await page.getByRole('menu').count(),
    0,
    'Escape closes the menu'
  );
  step('the menus of a row and a column');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkSort() {
  const { page, errors, context } = await openTables(browser);
  const before = await read(page);
  await openGrip(page, 'Owner 2', 'column');
  await choose(page, 'Sort descending');
  const [head, ...rows] = before;
  assertEqual(await read(page), [head, ...rows.reverse()], 'descending');
  assertEqual(
    await live(page),
    'Sorted by column 2, descending',
    'what is said'
  );
  await openGrip(page, 'Owner 2', 'column');
  await choose(page, 'Sort ascending');
  assertEqual(await read(page), before, 'ascending');
  await undo(page, 2);
  assertEqual(await read(page), before, 'two undo steps');
  step('a column sorts the rows');
  assertEqual(errors, [], 'errors');
  await context.close();
}

/** Rows of numbers are often sorted right after they were pasted. */
async function checkPaste() {
  const { page, errors, context } = await openTables(browser);
  const toolbar = page.locator(
    '[data-editor-floating-toolbar][data-state="open"]'
  );
  await click(page, 'Owner 1');
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '10\ta\n30\tb\n20\tc');
    const event = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
    });
    // Firefox leaves the data of a constructed event out.
    Object.defineProperty(event, 'clipboardData', { value: clipboardData });
    document.activeElement.dispatchEvent(event);
  });
  await page.waitForTimeout(400);
  assertEqual(await toolbar.count(), 0, 'the toolbar covers the handles');
  await openGrip(page, 'Owner', 'column');
  await choose(page, 'Sort descending');
  assertEqual(
    column(await read(page), 1),
    ['Owner', '30', '20', '10'],
    'sorted'
  );
  await click(page, '30');
  await page.keyboard.press('Shift+ArrowDown');
  await toolbar.waitFor();
  step('pasted cells leave the handles free');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkMove() {
  const { page, errors, context } = await openTables(browser);
  const before = await read(page);
  await hover(page, 'Owner 2');
  const from = await gripCenter(page, 'column');
  const all = await edges(page);
  await press(
    page,
    from,
    { x: from.x + 30, y: from.y },
    { x: all.at(-1) - 20, y: from.y + 40 }
  );
  assertEqual(await page.locator('[data-table-drop-line]').count(), 1, 'line');
  assertEqual(
    await page.locator('[data-table-ghost] table').count(),
    1,
    'ghost'
  );
  assertEqual(await read(page), before, 'nothing moves before the release');
  await page.screenshot({
    path: `${process.env.SHOTS ?? '/tmp'}/table-drag-${engine}.png`,
  });
  await page.mouse.up();
  await settle(page);
  assertEqual(
    (await read(page))[0],
    ['Task', 'Due', 'Budget', 'Owner'],
    'order'
  );
  assertEqual(await live(page), 'Column moved to 4 of 4', 'announcement');
  assertEqual(await frames(page), 1, 'the moved column keeps its frame');
  const marked = page.locator('[data-table-grip=column] [data-active]');
  assertEqual(await marked.count(), 1, 'its handle is marked');
  await hover(page, 'Task 2');
  assertEqual(await marked.count(), 0, 'the handle of another column is not');
  assertEqual(await page.getByRole('menu').count(), 0, 'a drag opens no menu');
  await page.keyboard.press('Control+z');
  await settle(page);
  assertEqual(await read(page), before, 'the keyboard undoes a moved column');
  await hover(page, 'Owner 3');
  const row = await gripCenter(page, 'row');
  const { y } = await boxOf(page, 'Task 1');
  await press(
    page,
    row,
    { x: row.x, y: row.y - 20 },
    { x: row.x + 10, y: y + 4 }
  );
  await page.mouse.up();
  await settle(page);
  assertEqual(
    column(await read(page), 0),
    ['Task', 'Task 3', 'Task 1', 'Task 2'],
    'rows'
  );
  await page.keyboard.press('Control+z');
  await settle(page);
  assertEqual(await read(page), before, 'the keyboard undoes a moved row');
  step('dragging a column and a row');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkMerge() {
  const { page, errors, context } = await openTables(browser);
  const before = await read(page);
  const [a, b] = [await boxOf(page, 'Owner 1'), await boxOf(page, 'Due 2')];
  await press(page, { x: a.x + 40, y: a.y + 20 }, { x: b.x + 40, y: b.y + 20 });
  await page.mouse.up();
  await settle(page);
  await page.waitForTimeout(350);
  assertEqual(await live(page), 'Selected cells: 2 by 2', 'announcement');
  const target = await boxOf(page, 'Due 1');
  await page.mouse.click(target.x + 30, target.y + 20, { button: 'right' });
  await page.getByRole('menu').first().waitFor();
  assertEqual(await frames(page), 1, 'a menu keeps the frame of the cells');
  await choose(page, 'Merge cells');
  assertEqual(
    (await read(page))[1][1],
    '2x2:Owner 1+Due 1+Owner 2+Due 2',
    'merged'
  );
  assertEqual(await live(page), 'Merged cells: 2 by 2', 'announcement');
  await undo(page);
  assertEqual(await read(page), before, 'one undo');
  step('select by dragging, merge from the context menu');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkKeyboard() {
  const { page, errors, context } = await openTables(browser);
  await click(page, 'Owner 1');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  await settle(page);
  assertEqual(await page.locator('[data-table-selection]').count(), 1, 'frame');
  await page.keyboard.press('Delete');
  await settle(page);
  const rows = await read(page);
  assertEqual(
    [rows[1][1], rows[1][2], rows[2][1], rows[2][2]],
    ['', '', '', ''],
    'cleared'
  );
  assertEqual(
    await page.locator('[data-table-selection]').count(),
    1,
    'cells stay selected'
  );
  step('Shift and arrows select, Delete clears');
  assertEqual(errors, [], 'errors');
  await context.close();
}

/** The keys to both ends of a document work the same with cells selected. */
async function checkEnds() {
  const { page, errors, context } = await openTables(browser, {
    query: { size: '40x3', box: '320px' },
  });
  const textbox = page.locator('[role=textbox]');
  await page.evaluate(() => window.tables.addLines('First line', 'Last line'));
  for (const [keys, written] of [
    ['Control+End', 'Last line!'],
    ['Control+Home', '!First line'],
  ]) {
    await click(page, 'Owner 20');
    await page.keyboard.press('Shift+ArrowDown');
    await settle(page);
    assertEqual(await frames(page), 1, 'cells');
    await page.keyboard.press(keys);
    await settle(page);
    assertEqual(await frames(page), 0, `${keys} lets the cells go`);
    await page.keyboard.type('!');
    const line = textbox.locator('p', { hasText: written });
    await line.first().waitFor();
    const isShown = await line.first().evaluate((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      const box = element.closest('[role=textbox]').parentElement;
      const area = box.getBoundingClientRect();
      return top >= area.top - 1 && bottom <= area.bottom + 1;
    });
    assertEqual(isShown, true, `${keys} scrolls there`);
  }
  step('Control with Home and End leaves selected cells');
  assertEqual(errors, [], 'errors');
  await context.close();
}

async function checkQuiet() {
  const { page, context } = await openTables(browser, {
    query: { readonly: 1 },
  });
  await hover(page, 'Owner 2');
  assertEqual(await page.locator('[data-table-tools]').count(), 0, 'read-only');
  await context.close();
  const two = await openTables(browser, {
    query: { editors: 2 },
    viewport: { width: 1100, height: 1300 },
  });
  await hover(two.page, 'Owner 2');
  assertEqual(
    await two.page.locator('[data-table-tools]').count(),
    1,
    'one of two editors'
  );
  assertEqual(await grip(two.page, 'row').count(), 1, 'one handle');
  await two.page.mouse.move(5, 5);
  await two.page.waitForTimeout(300);
  assertEqual(
    await two.page.locator('[data-table-tools]').count(),
    0,
    'gone after leaving'
  );
  step('nothing in a read-only document, and only one of two editors');
  await two.context.close();
}

/** Playwright moves fingers in Chromium only. */
async function checkTouch() {
  if (engine !== 'chromium') return;
  const { page, errors, context } = await openTables(browser, {
    viewport: { width: 390, height: 760 },
    hasTouch: true,
    isMobile: true,
  });
  const cell = page.locator('td').filter({ hasText: 'Owner 2' });
  await cell.tap();
  for (const axis of ['row', 'column']) {
    const { width, height } = await grip(page, axis)
      .getByRole('button')
      .boundingBox();
    assert(Math.min(width, height) >= 44, `${axis} handle: ${width}x${height}`);
  }
  await grip(page, 'column').getByRole('button').tap();
  await page.getByRole('menu').first().waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').first().waitFor({ state: 'detached' });
  const before = await cell.boundingBox();
  const knob = await page.getByRole('separator').boundingBox();
  const point = { x: knob.x + knob.width / 2, y: knob.y + 20 };
  const client = await context.newCDPSession(page);
  const touch = (type, x) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: point.y }],
    });
  await touch('touchStart', point.x);
  for (let moved = 10; moved <= 40; moved += 10) {
    await touch('touchMove', point.x + moved);
    await settle(page);
  }
  await touch('touchEnd');
  await settle(page);
  const after = await cell.boundingBox();
  assertEqual(Math.round(after.width - before.width), 40, 'width by finger');
  assertEqual((await saved(page)).colWidths.length, 4, 'saved once');
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
  }));
  assertEqual(scrollWidth, innerWidth, 'the page itself does not scroll');
  await undo(page);
  assertEqual((await saved(page)).colWidths, undefined, 'one undo');
  step('a finger opens the sheet and drags a column edge');
  assertEqual(errors, [], 'errors');
  await context.close();
}

const checks = [
  checkTouch,
  checkInsert,
  checkMenus,
  checkSort,
  checkPaste,
  checkMove,
  checkMerge,
  checkKeyboard,
  checkEnds,
  checkQuiet,
];
let failures = 0;
await Promise.all(
  checks.map(async (check) => {
    try {
      await check();
    } catch (error) {
      failures++;
      console.log(`FAIL ${check.name}: ${String(error.message).slice(0, 700)}`);
    }
  })
);
await browser.close();
console.log(JSON.stringify({ engine, passed, failures }, null, 2));
process.exit(failures ? 1 : 0);
